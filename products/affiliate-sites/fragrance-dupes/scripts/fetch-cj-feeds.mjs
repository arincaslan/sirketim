/**
 * Download CJ product feeds through CJ Data Transfer.
 *
 * WHY THIS EXISTS
 * CJ's daily "Export is Ready" mail from datatransfer@cj.com carries only the FILE NAME, never the
 * file. The file sits at a fixed URL under our CID and is fetched with HTTP Basic auth (user = CID,
 * password in the CJ_DT_PASS environment variable, never in the repo). The weekly catalogue run
 * (CATALOGUE-RUN.md) calls this first. Known file names live in scripts/feeds/cj-subscriptions.json;
 * when CJ renames a file the fetch 404s and the run reads the new name off the newest CJ mail.
 *
 * WHY IT REFUSES A MISMATCHED ADVERTISER
 * A subscription is one advertiser. If the LINK column of what arrived names any other advertiser
 * (or the body is not a zip, e.g. a login page), the download is deleted: ingesting one merchant's
 * rows under another's link namespace would ship buy links to the wrong shop.
 *
 * Run (from the project dir):
 *   node scripts/fetch-cj-feeds.mjs [--only <slug>] [--file <slug>=<fileName>]
 * Exit: 0 all fetched and verified, 1 config/credential error, 2 at least one 404, 3 refused.
 * Output: scripts/feeds/<slug>-<yyyymmdd>.zip, extracted into scripts/feeds/<slug>-<yyyymmdd>/.
 * The feeds are licensed data and stay gitignored. Nothing here ever prints the password.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const SAFE_FILE = /^[A-Za-z0-9_.-]+\.zip$/;

/** Windows' bsdtar reads zip; Git Bash's GNU tar (first on PATH there) does not. */
export const ZIP_TAR =
  process.platform === "win32" ? join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : "bsdtar";

export function feedUrl(cid, subId, file) {
  return `https://datatransfer.cj.com/datatransfer/files/${cid}/outgoing/productcatalog/${subId}/${file}`;
}

export function advertiserIdsInFeed(tsv) {
  const lines = tsv.split(/\r?\n/).filter(Boolean);
  const col = lines[0].split("\t").indexOf("LINK");
  const ids = new Set();
  if (col < 0) return ids;
  for (const line of lines.slice(1)) {
    const m = /click-(\d+)-(\d+)/.exec(line.split("\t")[col] ?? "");
    if (m) ids.add(m[2]);
  }
  return ids;
}

export function isZip(bytes) {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

export async function fetchFeed({ cid, sub, file, pass, fetchImpl }) {
  const auth = "Basic " + Buffer.from(`${cid}:${pass}`).toString("base64");
  const res = await fetchImpl(feedUrl(cid, sub.id, file), { headers: { Authorization: auth } });
  if (res.status !== 200) return { status: res.status };
  return { status: 200, bytes: new Uint8Array(await res.arrayBuffer()) };
}

const ymd = (d) => d.toISOString().slice(0, 10);

function parseArgs(argv) {
  const only = argv.includes("--only") ? argv[argv.indexOf("--only") + 1] : null;
  const files = {};
  argv.forEach((a, i) => {
    if (a !== "--file") return;
    const [slug, ...rest] = String(argv[i + 1] ?? "").split("=");
    files[slug] = rest.join("=");
  });
  return { only, files };
}

export async function main(argv, env, deps = {}) {
  const log = deps.log ?? ((s) => console.log(s));
  const error = deps.error ?? ((s) => console.error(s));
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? new Date();
  const feedsDir = resolve(env.CJ_FEEDS_DIR ?? join(HERE, "feeds"));
  const subsFile = resolve(env.CJ_SUBS_FILE ?? join(HERE, "feeds", "cj-subscriptions.json"));

  const { only, files } = parseArgs(argv);
  for (const [slug, name] of Object.entries(files)) {
    if (!SAFE_FILE.test(name)) {
      error(`--file ${slug}: refusing unsafe file name (must match ${SAFE_FILE})`);
      return 1;
    }
  }
  if (!env.CJ_DT_PASS) {
    error("CJ_DT_PASS is not set. Set it as a user environment variable; it is never stored in the repo.");
    return 1;
  }

  const raw = readFileSync(subsFile, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const config = JSON.parse(raw);
  const subs = config.subscriptions.filter((s) => !only || s.slug === only);
  if (subs.length === 0) {
    error(`No subscription matches --only ${only}`);
    return 1;
  }

  let code = 0;
  const worse = (c) => (code = Math.max(code, c));
  const stamp = ymd(now).replaceAll("-", "");

  for (const sub of subs) {
    const file = files[sub.slug] || sub.lastFile;
    if (!file) {
      log(`404 ${sub.slug} ${sub.id} (no known file name; read it from the newest CJ mail)`);
      worse(2);
      continue;
    }
    const got = await fetchFeed({ cid: config.cid, sub, file, pass: env.CJ_DT_PASS, fetchImpl });
    if (got.status === 404) {
      log(`404 ${sub.slug} ${sub.id} ${file}`);
      worse(2);
      continue;
    }
    if (got.status !== 200) {
      error(`HTTP ${got.status} ${sub.slug} ${sub.id} ${file}${got.status === 401 ? " (check CJ_DT_PASS)" : ""}`);
      worse(1);
      continue;
    }
    if (!isZip(got.bytes)) {
      error(`REFUSED ${sub.slug}: response is not a zip (${got.bytes.length} bytes)`);
      worse(3);
      continue;
    }

    const zipPath = join(feedsDir, `${sub.slug}-${stamp}.zip`);
    const outDir = join(feedsDir, `${sub.slug}-${stamp}`);
    writeFileSync(zipPath, got.bytes);
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });
    const discard = () => {
      rmSync(outDir, { recursive: true, force: true });
      rmSync(zipPath, { force: true });
    };
    try {
      execFileSync(ZIP_TAR, ["-xf", zipPath, "-C", outDir], { stdio: "ignore" });
    } catch {
      error(`REFUSED ${sub.slug}: could not extract the zip`);
      discard();
      worse(3);
      continue;
    }
    const txt = readdirSync(outDir).filter((f) => f.endsWith(".txt"));
    if (txt.length !== 1) {
      error(`REFUSED ${sub.slug}: expected one .txt in the zip, found ${txt.length}`);
      discard();
      worse(3);
      continue;
    }
    const txtPath = join(outDir, txt[0]);
    const body = readFileSync(txtPath, "utf8");
    const head = body.split(/\r?\n/).slice(0, 201).join("\n");
    const ids = advertiserIdsInFeed(head);
    if (ids.size !== 1 || !ids.has(sub.advertiserId)) {
      error(`REFUSED ${sub.slug}: expected advertiser ${sub.advertiserId}, feed names [${[...ids].join(", ")}]`);
      discard();
      worse(3);
      continue;
    }
    const rows = body.split(/\r?\n/).filter(Boolean).length - 1;
    log(`OK ${sub.slug} ${rows} rows ${txtPath}`);
    sub.lastFile = file;
    sub.lastFetched = ymd(now);
  }

  writeFileSync(subsFile, JSON.stringify(config, null, 2).replaceAll("\n", eol) + eol);
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2), process.env);
}
