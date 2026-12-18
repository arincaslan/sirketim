# Counterscent weekly catalogue run: design

Date: 2026-12-18. Status: approved by the founder 2026-12-18.

## Intent

New fragrances launch every week, and the catalogue (`products/affiliate-sites/fragrance-dupes`, 217 references across 24 house files) grows only when someone hand-writes entries. Louis Vuitton has one reference, and it is not the only thin house. The founder wants the catalogue to grow **every week, with originals and dupes, without having to start it.**

## Goals

- Once a week, unattended, on the founder's win10 machine, the run:
  1. pulls fresh merchant data;
  2. adds up to **10 new originals**, each with a researched note pyramid and, wherever a live merchant stocks it, a licensed photograph and a working buy link;
  3. adds every **new dupe listing** that a live dupe-side merchant supports with a retailer-cited pairing;
  4. builds the way Cloudflare does, pushes to `main` (which deploys), and proves the deploy;
  5. leaves a report in Turkish for the founder.
- The founder never has to type anything for a normal week.

## Non-goals

- Payment rail (separate conversation, see memory `project_payment_rail_instant_setup`).
- Enrolling new merchants, and wiring The Fragrance Outlet as a third originals merchant (approved on CJ, founder 2026-12-18; a separate task). The run still downloads its feed.
- Awin feed downloads. No Awin API key exists. The Awin dupe merchants are read from their public Shopify product JSON, as batch A2 already did.
- The `/originals` shop list, guides, and the producer console.

## Anti-goals (a run that does any of these has failed, even if it deploys)

- Publishing a note pyramid that was guessed, or that is the merchant's `topnote_` tag data (measured 0.57 agreement, CLAUDE.md "note tags").
- Linking a flanker, a "Type Perfume Oil", a tester or a gift set as the original.
- Publishing an editorial-judgement dupe pairing (no retailer citation) without the founder seeing it.
- Generating or retouching a bottle image, or taking one from a merchant we do not earn from.
- Committing the founder's in-progress work. Their working copy is routinely dirty.
- A credential in the repo, in a committed file, or in a log.
- Hundreds of affiliate clicks from one IP. `check:links` samples by default and stays that way.

## Constraints found while designing

- **Feeds are licensed and gitignored** (`scripts/feeds/`), so the dupe and image work cannot run in a cloud routine. That is why it runs on win10.
- **CJ feeds are pulled, not emailed.** Each daily `datatransfer@cj.com` mail carries only a file name. The file comes from `https://datatransfer.cj.com/datatransfer/files/8058200/outgoing/productcatalog/<subscriptionId>/<file>` with HTTP Basic auth (user = CID). Measured 2026-12-18: both `The_Fragrance_Outlet-Like_product_feed_sep_2026-shopping.txt.zip` (322160) and `Perfumania_com-Like_product_feed_Aug_2026-shopping.txt.zip` (321049) returned 200. Their names did not change between mails, so a known name usually works. IRFE's names do rotate by date.
- **The FragranceShop "productlist" subscription is not delivering.** No mail for it in 120 days, and its feed is not on disk. FragranceShop's 116 original links still resolve from the last ingest. The run reports this. It does not try to fix it.
- **Perfumania's CJ feed is now its full designer catalogue** (6,010 rows, 504 brands), not the 66-row house line the docs describe. The run keeps using `ingest-perfumania.mjs` (storefront, no credential). The stale doc gets corrected in the first run's commit.
- **Louis Vuitton is in no feed.** It sells only in its own boutiques. LV and similar houses can be added only as researched references with no photograph and no buy button. `fragrance-image.tsx` already renders the note-signature mark for that case.
- **Dupe supply is the bottleneck, not effort.** The three dupe merchants were mined to their ceiling in September. Most weeks will add zero to a handful of dupes, and the report says so rather than padding.
- Re-ingesting a merchant rewrites its prices, so `lib/price-dates.ts` must change in the same commit.
- Deploy = push to `main`. The run holds no Cloudflare credential, the same as the guide rotation.

## Approaches considered

| | What | Trade-off |
|---|---|---|
| A | Cloud routine adds originals; the founder runs a weekly local dupe pass by hand | Safest; dupes depend on the founder remembering |
| B | **Windows Task Scheduler starts headless Claude Code weekly on win10; it does everything** | Fully hands-off; win10 must be on (missed runs fire at next boot); dupes publish unattended, so the gates must be tighter |
| C | Everything in the cloud, dupes from web research | Rejected: no buy link, no licensed image, breaks "every listing from a live merchant" |

**Founder picked B** (2026-12-18).

## Design

### Runner
- A Windows scheduled task, **"Counterscent weekly catalogue"**, every **Thursday 10:00** Europe/Istanbul. Mondays already carry the guide rotation and board routines that push to `main`. "Run as soon as possible after a missed start" is on, so a powered-off Thursday runs at next boot.
- It runs `scripts/weekly-catalogue/run.ps1` (committed, no secrets), which:
  1. uses a **dedicated clone** at `%USERPROFILE%\counterscent-catalogue-run\sirketim`, never the founder's working copy;
  2. `git fetch` + `git reset --hard origin/main` there (the clone holds no human work), then runs `npm install` in the project;
  3. starts `claude -p` with a fixed prompt that only points at the runbook. Changing the procedure means editing the runbook, never the task;
  4. writes the full transcript to `%USERPROFILE%\counterscent-catalogue-run\logs\<date>.log`, which stays local.
- Tool limits: an allowlist (headless Claude refuses any tool not on it) plus every other MCP server denied by name. *Changed during the build, 2026-12-18:* `--strict-mcp-config` was the first design, but measured headless it also drops the claude.ai Gmail connector, so it is not used. Gmail is allowed only through `search_threads` and `get_message`, and every other Gmail tool is listed in `--disallowedTools`. Bash, Read, Write, Edit, Glob, Grep, WebSearch and WebFetch are allowed. The plan verifies that `claude -p` really exposes the claude.ai Gmail connector. If it does not, the run uses only the known file names and reports any 404.
- Model: `claude-sonnet-5-5`, matching the guide rotation. The founder can change it in `run.ps1`.

### Credential
- `CJ_DT_PASS` is a **user environment variable on win10 only**, set once. The task inherits it. Nothing writes it to disk in the repo, the logs, or a commit, and the download script reads it from the environment. The Cloudflare key is never used.

### Runbook: `products/affiliate-sites/fragrance-dupes/CATALOGUE-RUN.md`
Shaped like `GUIDE-ROTATION.md`: a "why it is shaped like this" section, then numbered steps.

0. **Start clean** in the dedicated clone. Read the project `CLAUDE.md`.
1. **Fetch.** A new `scripts/fetch-cj-feeds.mjs` downloads 321049, 322160 and 322161 by their last known names into `scripts/feeds/<merchant>-<date>/`, and checks the advertiser id in `LINK` matches the subscription's expected one. On 404 the agent finds the newest `datatransfer@cj.com` mail for that subscription, reads the file name, and retries with `--file`. Last known names live in `scripts/feeds/cj-subscriptions.json` (committed; names and ids only).
2. **Refresh what feeds the new entries.** Re-run `ingest-perfumania.mjs --refresh` and the CJ ingest where its feed is present. Update `lib/price-dates.ts` for every merchant re-read.
3. **Choose originals (max 10).**
   - Pool: products a live originals merchant stocks that are not in `REFERENCES` (`ingest-cj-feed.mjs --candidates` and the Perfumania equivalent), plus a short list of houses no merchant carries (Louis Vuitton first).
   - Order: launches from the last 12 months first, then originals a dupe merchant already names ("Inspired by X" where X is missing), then houses with thin coverage.
   - At most **3 of the 10** may be merchant-less (no image, no buy button).
   - Refuse: flankers, "Type" oils, testers, sets, and anything whose identity is ambiguous on the merchant (the Sauvage Parfum and Scandal Le Parfum cases).
4. **Research each pyramid.** Independent sources must agree on top, heart and base: the house's own page plus one fragrance database or retailer description, or, when the house page is unreachable or gives no tiers, three independent sources agreeing on every tier (*changed during the build, 2026-12-18: the first dry run could reach no house page and added nothing*). If they disagree, or only give marketing prose, **drop it and record why** (the J'adore L'Or rule). Facets, longevity and sillage are editorial estimates, written as the existing entries are. `priceUsd`/`bottleMl` come from the retailer bottle actually stocked, otherwise from the house's own price. Append to `lib/data/houses/<house>.ts`, or add a new house file plus one line in `references.ts`. Re-run the ingests and image fetchers so links and photos attach through the generated files. `imageUrl` is never hand-set.
5. **Dupes.** Run `match-feed-pairings.mjs` over every dupe feed on disk, and read the three dupe merchants' public Shopify catalogues (`/collections/all/products.json`, then `/products/<handle>.js`) for products added since the last run. Publish only pairings the **retailer itself cites** (`pairingBasis`), confirmed in stock and correctly sized on the merchant's own page, and passing every existing gate (verbatim copy, flanker refusal, imputed-pyramid penalty, the 90/95 caps). Editorial-judgement candidates are **listed in the report, never published unattended.**
6. **Build and check** exactly as `GUIDE-ROTATION.md` step 6: root `WORKERS_CI=1 npm install`, `check-internal-links.mjs`, then `check-affiliate-links.mjs` limited to the new ids (sampled). If anything fails and cannot be fixed, push nothing.
7. **Commit only catalogue paths** (house files, references, generated data and images, `price-dates.ts`, `cj-subscriptions.json`, the run report, and docs corrected by this run), restore lockfiles, then `pull --rebase` + push with three retries. Message: `Catalogue run YYYY-MM-DD: +N originals / +M dupes`.
8. **Prove it is live** through the GitHub `Workers Builds: counterscent` check run, then curl each new `/fragrance/<slug>/` from this machine (force-resolved, per root CLAUDE.md).
9. **Report** in Turkish to `products/affiliate-sites/fragrance-dupes/catalogue-runs/YYYY-MM-DD.md`, committed with the run: what was added (with live URLs), what was researched and dropped and why, editorial dupe candidates awaiting the founder, merchant health (which feeds 404ed, FragranceShop still silent), and the step 6 and 8 results stated exactly. A failed run also writes its report and pushes only that file.

### How the founder sees it
- The report file in the repo, and the dashboard task the plan adds.
- Nothing is emailed. The run has no Gmail send rights by design.

## Left to the builder
- Exact `claude -p` flags and the PowerShell for task registration, verified by a real manual run before the schedule is enabled.
- Whether `--candidates` needs a Perfumania counterpart or can read `pm-offers.generated.ts`.
- How "launched in the last 12 months" is sourced (house press pages, database release year), as long as it is cited in the report.

## Founder answers (2026-12-18)
1. **The Fragrance Outlet (CJ 17353261)** is an approved CJ advertiser. Wiring it as a third originals merchant (link registry, ingest, images, legal pages) is its own task, outside this run.
2. **Thursday 10:00** was not answered. The run keeps "run as soon as possible after a missed start", so a powered-off Thursday runs at next boot.
