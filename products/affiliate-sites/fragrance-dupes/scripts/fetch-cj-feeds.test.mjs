// Tests for fetch-cj-feeds.mjs. Run: node --test scripts/fetch-cj-feeds.test.mjs
// Every test works in a fresh temp dir; nothing touches the real scripts/feeds/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { feedUrl, advertiserIdsInFeed, isZip, main, ZIP_TAR } from "./fetch-cj-feeds.mjs";

const NOW = new Date("2026-12-18T10:00:00Z");

function setup({ lastFile = "Outlet.txt.zip" } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "cjfetch-"));
  const subs = join(dir, "cj-subscriptions.json");
  writeFileSync(
    subs,
    JSON.stringify(
      {
        cid: "8058200",
        subscriptions: [
          { slug: "fragranceoutlet", id: "322160", advertiserId: "17353261", lastFile, lastFetched: "2026-12-17" },
          { slug: "irfe", id: "322161", advertiserId: "17213922", lastFile: null, lastFetched: null },
        ],
      },
      null,
      2,
    ) + "\r\n",
  );
  const lines = { out: [], err: [] };
  const deps = { now: NOW, log: (s) => lines.out.push(s), error: (s) => lines.err.push(s) };
  const env = { CJ_DT_PASS: "s3cr3t-test", CJ_FEEDS_DIR: dir, CJ_SUBS_FILE: subs };
  return { dir, subs, lines, deps, env };
}

function feedZip(advertiserId, rows = 2) {
  const src = mkdtempSync(join(tmpdir(), "cjzip-"));
  const body = ["ID\tLINK"]
    .concat(Array.from({ length: rows }, (_, i) => `${i}\thttps://www.anrdoezrs.net/click-101873278-${advertiserId}?url=x${i}`))
    .join("\n");
  writeFileSync(join(src, "feed-shopping.txt"), body);
  execFileSync(ZIP_TAR, ["-a", "-cf", join(src, "feed.zip"), "-C", src, "feed-shopping.txt"]);
  return new Uint8Array(readFileSync(join(src, "feed.zip")));
}

const respond = (status, body = "") => async () => new Response(body, { status });

test("feedUrl builds the CJ Data Transfer URL", () => {
  assert.equal(
    feedUrl("8058200", "322160", "a.zip"),
    "https://datatransfer.cj.com/datatransfer/files/8058200/outgoing/productcatalog/322160/a.zip",
  );
});

test("advertiserIdsInFeed reads the advertiser from the LINK column", () => {
  const tsv = "ID\tLINK\n1\thttps://www.anrdoezrs.net/click-101873278-17353261?url=a\n2\thttps://www.anrdoezrs.net/click-101873278-17353261?url=b\n";
  assert.deepEqual(advertiserIdsInFeed(tsv), new Set(["17353261"]));
});

test("isZip checks the PK magic", () => {
  assert.equal(isZip(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0])), true);
  assert.equal(isZip(new TextEncoder().encode("<html>")), false);
});

test("fetches, verifies and records a good feed", async () => {
  const t = setup();
  const code = await main(["--only", "fragranceoutlet"], t.env, { ...t.deps, fetchImpl: respond(200, feedZip("17353261", 3)) });
  assert.equal(code, 0);
  assert.ok(existsSync(join(t.dir, "fragranceoutlet-20261218", "feed-shopping.txt")));
  assert.match(t.lines.out.join("\n"), /^OK fragranceoutlet 3 rows /m);
  const saved = JSON.parse(readFileSync(t.subs, "utf8"));
  assert.equal(saved.subscriptions[0].lastFetched, "2026-12-18");
  assert.match(readFileSync(t.subs, "utf8"), /\r\n/, "keeps CRLF");
});

test("rejects wrong advertiser", async () => {
  const t = setup();
  const code = await main(["--only", "fragranceoutlet"], t.env, { ...t.deps, fetchImpl: respond(200, feedZip("17335854")) });
  assert.equal(code, 3);
  assert.equal(existsSync(join(t.dir, "fragranceoutlet-20261218")), false);
  assert.equal(existsSync(join(t.dir, "fragranceoutlet-20261218.zip")), false);
});

test("rejects non-zip body", async () => {
  const t = setup();
  const code = await main(["--only", "fragranceoutlet"], t.env, { ...t.deps, fetchImpl: respond(200, "<html>login</html>") });
  assert.equal(code, 3);
  assert.deepEqual(readdirSync(t.dir), ["cj-subscriptions.json"]);
});

test("404 returns 2", async () => {
  const t = setup();
  const code = await main(["--only", "fragranceoutlet"], t.env, { ...t.deps, fetchImpl: respond(404) });
  assert.equal(code, 2);
  assert.match(t.lines.out.join("\n"), /^404 fragranceoutlet 322160 Outlet\.txt\.zip$/m);
});

test("a subscription with no known file reports 404 without calling CJ", async () => {
  const t = setup();
  let called = false;
  const code = await main(["--only", "irfe"], t.env, { ...t.deps, fetchImpl: async () => ((called = true), new Response("", { status: 200 })) });
  assert.equal(code, 2);
  assert.equal(called, false);
  assert.match(t.lines.out.join("\n"), /^404 irfe 322161 /m);
});

test("--file overrides the known name", async () => {
  const t = setup();
  let url = "";
  await main(["--only", "fragranceoutlet", "--file", "fragranceoutlet=New_feed-shopping.txt.zip"], t.env, {
    ...t.deps,
    fetchImpl: async (u) => ((url = u), new Response("", { status: 404 })),
  });
  assert.ok(url.endsWith("/322160/New_feed-shopping.txt.zip"));
});

test("rejects unsafe file name", async () => {
  const t = setup();
  const code = await main(["--file", "fragranceoutlet=../../x.zip"], t.env, { ...t.deps, fetchImpl: respond(404) });
  assert.equal(code, 1);
});

test("missing password exits 1", async () => {
  const t = setup();
  const { CJ_DT_PASS, ...env } = t.env;
  const code = await main([], env, { ...t.deps, fetchImpl: respond(200) });
  assert.equal(code, 1);
  assert.match(t.lines.err.join("\n"), /CJ_DT_PASS is not set/);
});

test("401 message never contains the password", async () => {
  const t = setup();
  const code = await main(["--only", "fragranceoutlet"], t.env, { ...t.deps, fetchImpl: respond(401, "bad") });
  assert.notEqual(code, 0);
  const all = t.lines.out.concat(t.lines.err).join("\n");
  assert.ok(all.length > 0);
  assert.equal(all.includes("s3cr3t-test"), false);
  assert.equal(all.includes(Buffer.from("8058200:s3cr3t-test").toString("base64")), false);
});
