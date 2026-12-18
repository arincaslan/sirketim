# Affiliate product feeds (gitignored)

Raw merchant product feeds land here and are **not committed** (`/scripts/feeds/` is
in `.gitignore`, this README excepted). They are licensed data delivered through an
affiliate network, large, and not ours to redistribute in a public repo. Ingest
scripts read a feed from here and write typed, reviewed data into `lib/data/` — the
feed file itself stays local.

**These files do not travel with a clone.** If a script here fails with "feed not
found", re-download it — from **Awin** for the `.csv` feeds, from **CJ** (Account →
Subscriptions) for the 87-column `.txt` ones — rather than assuming it is broken.
**CJ feeds download with one command since 2026-12-18:** `node scripts/fetch-cj-feeds.mjs`
(needs the `CJ_DT_PASS` environment variable; known file names and expected advertiser ids live in
`cj-subscriptions.json` here, the one tracked file besides this README). The weekly catalogue run
(`CATALOGUE-RUN.md`) calls it every Thursday.
**That failure is live right now:** `FragranceShop_com_-CJ_Product_Feed-shopping.txt`
is NOT on disk, so `node scripts/ingest-cj-feed.mjs` with no arguments exits at the
feed read and cannot reach its emit path at all. Anything that looks like "the
generated files are unchanged" is currently true only because nothing can be written.

## Files

| File | Source | Notes |
|---|---|---|
| `opulensi.csv[.gz]` | Awin advertiser **Opulensi Perfumes** (Awin ID **123248**), publisher 3064149 | 610 rows, all `currency=GBP`. 86 columns. **Tracking works** — this is the only merchant we can currently earn from. Middle-Eastern houses: Lattafa 132, Al-Rehab 98, Ard Al Zaafaran 58, Anfar 57, Sapil 38, Adyan 34, Maison Alhambra 16, Armaf 1. |
| `clone-of-perfume.csv[.gz]` | Awin advertiser **Clone of Perfume** (Awin ID **117395**), publisher 3064149. Approved 2026-09-03 | **11 rows**, all `currency=USD`. 86 columns. A **dupe house selling direct** — the brand ("The CLONE") and the shop are one company, so unlike Opulensi there is no reseller in between. **Tracking works.** 9 of the 11 rows became listings. |
| `aromapassions.csv[.gz]` | Awin advertiser **AromaPassions** (Awin ID **34989**), publisher 3064149. Approved 2026-09-03 | **230 rows**, all `currency=USD`. 86 columns. A **dupe house selling direct**, like Clone of Perfume. **Tracking works** (verified 2026-09-04). Every product names its own inspiration in `product_name`. **14 listings shipped 2026-09-04**, all on originals that had no alternative. **The stalest feed here — its prices, its stock, its sizes AND its image URLs are all wrong; see below.** |
| `my-perfume-shop.csv[.gz]` | Awin advertiser **My Perfume Shop** (Awin ID **106089**), publisher 3064149, delivered via `sftp://datafeeds.shareasale.com/Awin/161226/feed.zip` | ~9,844 rows, all `currency=USD`. 35 columns. Genuine designer fragrances — **originals-side**, not a dupe house. **Programme is CLOSED for tracking — do not ship buy links from this feed.** |
| `perfumania-<yyyymmdd>/Perfumania_com-Like_product_feed_Aug_2026-shopping.txt` | CJ advertiser **Perfumania.com** (CJ ID **17335854**), publisher 101873278. Subscription **feedparfumania** (ID **321049**), daily | **Re-measured 2026-12-18: 6,010 rows, 504 brands. The feed is now Perfumania's full designer catalogue**, not the 66-row house dupe line it was on 2026-09-08 (that history is in its section below). Still **not wired**: `pm-*` data comes from the storefront through `scripts/ingest-perfumania.mjs`, and the weekly run uses this feed only to spot candidates. |
| `fragranceoutlet-<yyyymmdd>/The_Fragrance_Outlet-Like_product_feed_sep_2026-shopping.txt` | CJ advertiser **The Fragrance Outlet** (CJ ID **17353261**), publisher 101873278. Subscription **fragranceOutlet** (ID **322160**), daily. **Approved** (founder, 2026-12-18) | 6,444 rows, 462 brands, `LAST_UPDATED` 2026-12-17. Genuine designer stock, originals-side. **Not wired**: no link registry entry, no ingest, no images. Wiring it as a third originals merchant is its own task. |
| `irfe-shopping-20261004.zip` + `irfe-20261004/IRFE-IRFE_PRODUCTS-shopping.txt` | CJ advertiser **IRFE** (CJ ID **17213922**), publisher 101873278. Subscription **"IRFE PRODUCTS"** (ID **322161**, CID **8058200**), **DAILY** schedule. Delivered 2026-10-04 | **20 rows**, all `currency=USD`. 87 columns, TAB-delimited. **A single niche fragrance HOUSE selling only its own compositions** — `BRAND` is `IRFE` on all 20 rows. It prices none of our 217 references, cites no designer original, and no dupe house we carry makes an alternative to it, so **it unblocks nothing in either direction.** Nothing is wired from it, nothing should be, and `17213922` is deliberately absent from every link-id registry. The **freshest feed this project has had** (`LAST_UPDATED` 2026-10-03, one day old on arrival) and the cleanest — which is the point of its section below. |

## Which feed backs what

Counts measured 2026-09-04; recompute rather than trusting them.

| Output | Feed | Script |
|---|---|---|
| `lib/data/merchant-offers.generated.ts` | my-perfume-shop | `scripts/ingest-feed.mjs` |
| `lib/data/feed-images.generated.ts` (156 reference images) | my-perfume-shop | `scripts/fetch-feed-images.mjs` |
| `lib/data/dupe-images.generated.ts` (**53** dupe images: 30 opulensi + 9 clone-of-perfume + 14 aromapassions) | opulensi, clone-of-perfume **and** aromapassions | `scripts/fetch-dupe-images.mjs` |
| the **53** real entries in `lib/affiliate-links.ts` (30 opulensi + 9 clone-of-perfume + 14 aromapassions) | all three dupe feeds | hand-written from feed rows, each traced first |
| **nothing at all** | Perfumania's CJ feed, **IRFE's CJ feed**, **The Fragrance Outlet's CJ feed** | — |

**That last row is load-bearing and is meant to stay.** Three of the files in the table above back no
output, each for its own reason (above and below), and an absent row would read as an omission rather than a
decision. Perfumania *does* back `pm-*` data, but off its **storefront** via
`scripts/ingest-perfumania.mjs`, never off its feed. IRFE backs nothing by any route.

`fetch-dupe-images.mjs` handles all three merchants from one `SOURCES` map — each entry names its
own `feed`, so a third merchant was a new `FEED` constant and a block of entries, exactly as the
script's header promised, with the loop untouched. **Do not fork the script per merchant**: the
orphan report at the bottom only works while one script owns `public/images/dupe/`.

**It now falls back to the merchant's live product page when a feed's image URL is dead**, added
2026-09-04 because *every* `merchant_image_url` in the AromaPassions export 404s (the shop
re-uploaded its photography, and Shopify CDN paths are content-addressed rather than stable). It
reports which images were rescued that way, so a feed rotting is visible rather than silent. The
licence is unchanged by this: it rests on the affiliate relationship, not on which of the enrolled
merchant's own URLs the bytes came from. **The general lesson is that `merchant_image_url` decays
like `search_price` and `in_stock` do** — it was simply the last of the three to be caught at it.

## Verifying a link actually earns — do this before adding any entry

**Being joined to a programme is not being able to earn from it.** My Perfume Shop is
approved, supplies a feed, and shows payment status green, and every one of its links
is dead. There is a script that checks every entry at once:

```bash
npm run check:links     # scripts/check-affiliate-links.mjs
```

Or by hand, to follow one redirect:

```bash
curl -s -o /dev/null -L -c - -w '  final: %{url_effective}\n' \
  "https://www.awin1.com/pclick.php?p=<aw_product_id>&a=3064149&m=<merchant_id>&clickref=probe"
```

Read three things off the result:

1. **The final URL is on the merchant's own domain.** Anything ending on
   `awin1.com/closedMerchant.html` is a programme that is not serving clicks.
2. **Our sub-ID survived** — but check the right place, see below.
3. **An `awc=` cookie is set**, of the form `awc=<merchantId>_<timestamp>_<hash>`.
   That cookie is the tracking. `-c -` prints the cookie jar to stdout.

### The sub-ID does NOT have to appear in the destination URL

**This produced a false failure on 2026-09-03 and the reasoning is worth keeping.**

Opulensi echoes our `clickref` back into the landing URL as `utm_id=3064149_<subId>`, and the
checker was written to assert that. It is **not an Awin guarantee** — it is Opulensi's own
Shopify theme copying a query parameter through. Clone of Perfume does not do it, so all nine of
its links were reported as "clicks would be unattributable" while tracking perfectly.

The channel that actually decides attribution is **Awin's own click cookie**, set on `.awin1.com`
at the *first* hop, before the merchant is involved at all:

```
aw<merchantId>=<affiliateId>|0|0|<timestamp>|<our clickref>|aw|<aw_product_id>
```

Both merchants set it, identically shaped — `aw123248=…` and `aw117395=…` — which is how you can
tell it is the network-level record and the URL echo is the merchant-specific extra.

To see it you must **follow the redirects by hand**: with `curl -L` (or `fetch(redirect:"follow")`)
only the final response's headers survive, and this cookie is set on the first one. Use `-c -` to
dump the whole jar:

```bash
curl -s -o /dev/null -L -c - "https://www.awin1.com/pclick.php?p=<pid>&a=3064149&m=<mid>&clickref=probe" \
  | grep "aw<mid>"
```

`npm run check:links` now does this itself and reports which channel carried the sub-ID
(`Awin click cookie aw117395` vs `... + destination URL`), so "verified out of band" and
"survived in the URL" are distinguishable rather than both printing a bare PASS. A link that
reaches **neither** channel still fails hard — that check was strengthened, not relaxed.

Per-advertiser context lives in `MERCHANT_NOTES` in that script. It is printed, never used to
skip a check.

Confirming a click in the **Awin dashboard** is the second half, and it is a different
question — it tells you Awin recorded the click, not just that the redirect worked:
Reports → *Performance* (or *Click Report*), set the date range to today, and look for
the click against advertiser 123248 with our `clickref` in the Click Ref column.
**Expect a delay of a few hours** — the report is not real time, so an absent click
within minutes of testing means nothing either way.

## `opulensi.csv` shape (86 columns)

- `aw_deep_link` — tracked link, `https://www.awin1.com/pclick.php?p=<pid>&a=3064149&m=123248`.
  Append `&clickref=<subId>`; `lib/affiliate-links.ts` stores the link *without* the
  sub-ID and composes it in `affiliateDestination()`, so attribution cannot be dropped.
- `product_name` — **588 of 610 carry the size in the name** ("… 100ml Extrait Perfume").
  This is the field that makes real price-per-ml possible; the My Perfume Shop feed has
  no size column at all.
- `brand_name` — a real separate column, 610/610 filled. My Perfume Shop has none.
- `search_price` + `currency` — GBP throughout. `rrp_price` is empty.
- `in_stock` / `stock_quantity` — both 610/610 filled, and **both were wrong at least once.**
  The Armaf limited edition carries `in_stock=1` in the feed while the live Opulensi page
  says `OutOfStock`. Feed stock is a snapshot taken at export; treat it as a hint and read
  real stock off the product page (`npm run check:links` does this). `stock_quantity` is
  the string `"true"`, not a number — it is not a quantity at all.
- `merchant_image_url` — Shopify CDN, 610/610. `large_image` and the `alternate_image*`
  columns are **empty**, so there is one usable image per product, not two.
- `aw_product_id` — the `p=` in the deep link. Keep data keyed on this: it is what makes
  a picture and a buy button provably refer to the same product.

## `clone-of-perfume.csv` shape (86 columns, 11 rows)

Same 86-column Awin template as `opulensi.csv`, so the column names carry over — but what is
*filled in* differs, and two of the differences matter.

- `aw_deep_link` — `https://www.awin1.com/pclick.php?p=<pid>&a=3064149&m=117395`. Works.
- `brand_name` — `Clone` on all 11 rows (the storefront brands itself "The CLONE"). Useless as a
  discriminator with a single-brand merchant, unlike Opulensi's eight houses.
- `description` — **the strongest field in this feed.** Every fragrance row carries a full
  top/heart/base pyramid *and* names the designer original outright ("Inspired by Baccarat Rouge
  540", "inspired by the iconic Sauvage"). Opulensi managed that on 21 of 610 rows; this managed
  it on 10 of 10. All nine listings are cited pairings as a result — none is editorial judgement.
- **NO SIZE FIELD, AND NO SIZE ANYWHERE.** `dimensions`, `specifications`, `product_model` and
  `colour` are **empty on all 11 rows**, the product names carry no size (unlike Opulensi, where
  588 of 610 do), and no ml or oz figure appears in any description. This is the same gap that
  stopped `ingest-feed.mjs` deriving a price-per-ml from My Perfume Shop, and it matters more
  here because bottle size feeds the "Nx cheaper per ml" claim. **Read the size off the live
  product page** (`merchant_deep_link`), where the buy block states `Size: 50ML / 1.7 OZ`.
  All nine listings turned out to be 50ml; none had to be guessed.
- **No concentration field either.** Also read off the product page — every one is
  `Extrait de Parfum`, stated in the buy block beside the size.
- `search_price` + `currency` — **USD**, against Opulensi's GBP. Currencies are never converted;
  `offers[]` is per-retailer and stores the merchant's own. Do not add conversion.
  **Two of eleven prices were stale** when checked against the live pages on 2026-09-03
  (Naked Cherry $39.99 → $45.00, Brave in Love $34.99 → $39.99). Prices decay fastest of all.
- `in_stock` / `stock_quantity` — `stock_quantity` is a real integer here (897–2023), not
  Opulensi's literal string `"true"`. Still do not trust it: read stock off the product page.
  On this feed the flag happened to be right — all nine were genuinely in stock.
- `merchant_image_url` — Shopify CDN, filled on all 11. `large_image` and `alternate_image*` empty,
  same as Opulensi: one usable image per product.
- `aw_product_id` — the `p=` in the deep link. Key data on it, as with Opulensi.

**Two rows are deliberately not listed:**

1. `Shipping protection` (44269697234) — a cart add-on, not a fragrance. It is the only row with
   `in_stock=0`. A feed row is not automatically a product.
2. `Lost in Symphony No. 83` (44269697230) — its stated inspiration, "Symphony", is not in
   `REFERENCES`. Left out rather than paired against a guess.

**The storefront is bigger than the feed.** The live site carries 17 products; the feed carries 11.
Delira No. 17 (Delina), Vallure No. 27 (Valaya), Libera No. 47 (YSL Libre), Layvish No. 67
(Layton), Pacific Soul No. 57 (LV Pacific Chill), Phantom Leather No. 97 (Ombré Leather) and
Imagine Noise No. 87 (Imagination) are on the site but **absent from the feed, so they have no
`aw_product_id` and no deep link can be built for them.** Several pair to originals we already
carry. Worth re-downloading the feed periodically to see whether they appear — do not hand-build
a link for one in the meantime.

## `aromapassions.csv` shape (86 columns, 230 rows) — the stalest feed here, and it still shipped

Same 86-column Awin template. Investigated 2026-09-04 for a 15-listing batch covering originals
with no alternative at all (Allure Homme Sport, Angel, Another 13, Antaeus, Bitter Peach, Bright
Crystal, Cedrat Boise, Chance Eau Tendre, Costa Azzurra, Crystal Noir, Eros, Eros Flame, Flora
Gorgeous Gardenia, Flowerbomb, Green Irish Tweed). All 15 pairings are sound and every product is
live and in stock. **Fourteen shipped the same day**; the fifteenth was withheld for a reason that
is about the merchant's copy rather than the feed (see "the one that did not ship", below).

**An earlier pass over this feed refused to write the batch at all**, on the reading that these are
oil concentrates. That reading was wrong and is disproved below — but the refusal was still the
right call at the time, because publishing an invented format claim about a real company's product
would have been the same failure class as the fabricated Dossier/ALT. listings. Read the "essential
oil" section before touching this merchant again; it is the most misreadable thing in this file.

- `product_name` — **the strongest pairing field of any feed here.** Every fragrance row states its
  inspiration in the title itself (`SPARK | Inspired by CHANEL ALLURE HOMME SPORT | …`), so every
  pairing is cited rather than editorial. Better even than Clone of Perfume, which needed the
  description read.
- `description` — carries a full top/heart/base pyramid, a `Concentration | 20%` figure, a
  `Sizes ||` list, and on some rows an ingredient list. **Two of those four are stale** (below).
- `brand_name` — **empty on all 230 rows.** Unlike Opulensi (610/610 filled) and Clone of Perfume
  (`Clone` on all 11). `vendor` on the live Shopify product is `Inspired by <ORIGINAL>`, which is a
  pairing hint, not a brand. The brand is AromaPassions itself.
- `search_price` + `currency` — USD. Direct-from-brand, so the Clone of Perfume exception applies:
  this *is* the street price. **But see the price decay below — the feed's figure often is not.**
- `merchant_image_url` — Shopify CDN, filled on every row, and **every single one 404s.** Checked
  2026-09-04 across all 14 shipped products; the URLs carry `v=17099…` timestamps from early 2024
  and the shop has since re-uploaded its photography under new content-addressed paths
  (`v=17582…`). `large_image`/`alternate_image*` empty, same as the other two Shopify feeds.
  `fetch-dupe-images.mjs` now falls back to `<merchant_deep_link>.js` → `featured_image` and says
  which images it rescued that way. **This is the first feed to prove that an image URL goes stale
  exactly like a price does** — do not assume the other two feeds are immune, just untested.
- `merchant_product_id` — **the field that decodes bottle size**, which nothing else in this feed
  does reliably. SKUs run `<CODE>-<NNN>[-suffix]`: bare = 30 ml, `-X` = 50 ml, `-XC` = 100 ml.
  Confirmed against the live variant list on every two-variant product (`-X`=$39=50 ml,
  `-XC`=$69=100 ml). Use this, not the `Sizes ||` line in the description.

### The feed is a stale snapshot of a store that has since dropped a whole size

**The 30 ml variant no longer exists anywhere on the live store.** Seven of the fifteen products
ship three feed rows each at $29 / $45 / $79 (30/50/100 ml). Every one of those products now offers
**only 50 ml and 100 ml**, at **$39 / $69** — except Bright Crystal, which is **$29 / $59**. So for
those seven, *all three* feed prices are wrong and one row describes a product that cannot be
bought. The eight two-variant products' prices ($39/$69) match live exactly.

Two consequences:

- **Never take `search_price` from this feed.** Read it off `/products/<handle>.js`, whose
  `variants[]` gives title, price in cents and a real `available` flag. That endpoint is the
  cheapest truth source found for any merchant here — it needs no HTML parsing.
- **Eros Flame has no usable feed row at all.** Its only row is `VRF-093` @ $29, the delisted 30 ml.
  It is still linkable, because the pclick deep link is product-level (see `MERCHANT_NOTES` in
  `scripts/check-affiliate-links.mjs`), but nothing in the feed describes a product you can buy.

The description prose decays independently of the variant list: EROTIC's live description still
reads `Sizes || 30 ml | 50 ml | 100 ml` while its variant picker offers two. **The variant list is
the truth; the prose is marketing that nobody updated.**

**One correction to an earlier note in this file, which said Green Irish Tweed's
`merchant_deep_link` 404s.** It does not, in the export currently on disk: both its rows carry
`/products/revive-creed-green-irish-tweed-dupe-perfume-men`, which resolves. The handle **without**
the `-men` suffix 404s, so the earlier note had the two the wrong way round or read an older
export. Re-check a `merchant_deep_link` against the live store rather than trusting either version
of this paragraph — the general point (the tracked `aw_deep_link` is re-resolved by Awin and is the
more durable of the two) still stands and is worth keeping.

### The "essential oil" wording is about the materials, not the base

This is the one that stopped an earlier pass writing any listing at all, and it is worth stating
plainly because the misreading is very easy to make.

Every product title in this range contains **"Essential Oil Fragrance"**, and the body copy says the
formula is "Scented using … Essential Oils" and made with "genuine and natural essential oils". Read
quickly, that says *oil concentrate* — a format that would project far less than an alcohol spray
and would deserve honest, lower `sillage` facets plus a format disclosure.

**The merchant's own ingredient list says otherwise.** Five of the fifteen publish one, and all five
begin **`alcohol, aqua, …`** — verified on the live product pages 2026-09-04, not just in the feed
(Costa Azzurra, Bitter Peach, Another 13, Angel, Flowerbomb; the other ten say "Ingredient List
Coming Soon"). Nothing in any title, description or product page says *roll-on*, *rollerball*,
*oil-based* or *alcohol-free*, and every product is sold in conventional 50/100 ml bottles at a
stated `Concentration | 20%`, labelled *Extrait de Parfum*.

So these are **alcohol-based perfumes at a stated 20% concentration** — if anything a *higher*
stated concentration than the EDT/EDP originals they are paired against, not a weaker format.
"Essential oil" describes the aromatic materials, exactly as it does for most perfumery.

**Do not write these listings as oil concentrates, and do not mark sillage down on that basis.** It
would put an invented format claim about a real company's product into published copy, contradicted
by that company's own live ingredient list — the same failure class as the fabricated Dossier/ALT.
listings and the invented reviews, just arrived at by trusting merchant marketing instead of memory.

The honest disclosure, if one is wanted, is the *stated concentration* and its limits: AromaPassions
states 20% Extrait de Parfum; we have not verified it; and concentration is not material quality, so
a higher percentage does not make it a closer match. That is a claim we can source.

**This is the same trap as the pheromone marketing on these products, pointed the other way.** Both
are seller claims. One was correctly refused; the other was nearly adopted because it sounded like a
product fact rather than a marketing line. Neither belongs in a verdict unsupported. The listings
that shipped rate facets on notes and character alone, with no format field and no score adjustment
of any kind, and mention the 20% figure only where it is attributed to AromaPassions and paired with
"concentration is not similarity".

### What shipped, 2026-09-04 — 14 of 15, and the one that did not

Fourteen listings, one per product, each with **an offer per live size** (50ml and 100ml) and a
single product-level affiliate link shared by both. Every original covered had no alternative before
this, so the site's reach went 27 → 41 originals.

**ILLUMINATE (Versace Crystal Noir) was withheld.** AromaPassions declares Crystal Noir's own
pyramid back note for note across all three layers, publishes no ingredient list, and offers nothing
else of its own. `isVerbatimCopy()` needs notes **and** facets to match, so the only two ways to
publish it were to invent facet differences purely to clear the copy-detection threshold, or to ship
a listing `getRankedDupesFor()` correctly hides everywhere while its link and photograph sat in the
tree pointing at nothing. Both are worse than its absence.

**GLAMOROUS (Bright Crystal) is the same situation and it shipped**, because the merchant writes
"Ice" and "Lotus" where the catalogue records "Ice Accord" and "Lotus Flower" and the normalising
rule never adds a qualifier. Those two strings are the only thing keeping it clear of the copy
check. That is the copy gate working at slightly different points on two near-identical cases, not
an inconsistency to tidy — but know it before editing those notes.

### Three things about this merchant that generalise

1. **A feed can be stale in a field you have not thought to distrust yet.** This one was stale in
   prices, in stock, in the size list, in the description prose *and* in every image URL. The
   working assumption should be that **only the ids are durable** — `aw_product_id` and
   `merchant_product_id` — and everything else is read off the live store.
2. **A merchant can contradict itself between two documents on the same page, and it matters which
   one you score.** HEAVENLY's note pyramid is a fruity floral with no chocolate or caramel; its
   ingredient list on the same page contains patchouli, vanilla and ethyl maltol — the caramel
   material that is the backbone of Angel. FREEDOM's pyramid shares almost nothing with Another 13;
   its ingredient list is nearly pure amber and musk molecules, which is a much closer description
   of what Another 13 actually is. SENSUAL's list contains olibanum, Costa Azzurra's own base note,
   which its pyramid omits. **Score the pyramid, because that is what is comparable across the
   catalogue — and say in the verdict when the ingredient list disagrees.** It is the best evidence
   on the page that a low score is a limit of the data rather than a verdict on the bottle.
3. **A cheap original is where the dupe economics stop working, and the site has to say so.** This
   batch produced the first listing that is *more expensive per millilitre than the original it
   copies* (EROTIC, $0.78/ml against Versace Eros at $0.75/ml). Both call sites rendered
   `${multiple.toFixed(1)}x cheaper` unconditionally and would have printed "1.0x cheaper" — a false
   price claim, one click from the page that disproves it. Fixed with `describeValueMultiple()` in
   `lib/similarity.ts`, which returns "no cheaper" or "Nx more expensive" as warranted. Expect this
   again on any merchant paired against sub-$100 designer bottles.

## `FragranceShop_com_-CJ_Product_Feed-shopping.txt` shape (87 columns, 5,802 rows) — the first CJ feed

Delivered 2026-09-07 as `productlist-shopping-20260907.zip`. **Tab-delimited, not comma** — and that is the right choice rather than a nuisance, because fragrance note lists are dense with commas. Verified across all rows: **zero** fields containing a double-quote and **zero** rows with a field count other than the header's, so a plain `split("\t")` is correct here and a CSV parser would be wrong (an unquoted apostrophe is ordinary data).

> **CORRECTION, 2026-10-04 — the "zero double-quotes" half of that was true of this export and got generalised to CJ, and it is false.** The IRFE export has **four** rows whose `DESCRIPTION` is wrapped in double quotes, CSV-style, because the description contains commas. Both halves of the paragraph above remain true *of FragranceShop*; only one of them is a property of the format.
>
> **What still holds, and is the part to carry forward:** `split("\t")` is correct on every CJ export delivered here, and what licenses it is the FIELD-COUNT check, not the quote count. A double quote inside a tab-separated field is harmless. What would break the split is a **tab inside a quoted field** — and that lengthens the row, so it shows up as a field count other than the header's. No delivered export has one (FragranceShop 0 ragged of 5,802; Perfumania 0 of 66; IRFE 0 of 20).
>
> So the rule is **verify the delimiter per feed, never per network**, and verify it on the invariant rather than on the incidental. `node scripts/ingest-cj-feed.mjs --inspect --feed <path>` now prints both numbers — the quote count labelled as a per-feed fact, the ragged count as the thing that decides the parser — precisely so the next reader measures it instead of quoting this document.

**The format sample had 66 columns. The real export has 87.** Read the delivered header.

Columns that matter, against the Awin equivalents:

| CJ | Awin | note |
|---|---|---|
| `TITLE` | `product_name` | **carries the bottle size** — "... Spray 3.4 oz" — on 99.4% of rows |
| `BRAND` | `brand_name` | separate from the title, which often omits it ("Sauvage Elixir Cologne for Men" is filed under Christian Dior) |
| `LINK` | `aw_deep_link` | **already an affiliate click URL**; CJ pre-wraps it, so there is no link to build. The merchant's own URL is inside it as a `url=` parameter |
| `PRICE` | `search_price` | one string, `"8.95 USD"` — split it |
| `IMAGE_LINK` | `merchant_image_url` | see the stock-photo warning below |
| `AVAILABILITY` | `in_stock` | `in_stock` on all 5,802 rows, so it says nothing |

Four things to know before touching it:

- **1,213 rows (21%) are the merchant's OWN dupe oils**, titled `<Real Fragrance> - Type Perfume Oil 1 oz Roll-on` at $7.95–$13.95. Our originals merchant is also a dupe seller. Never let one match an original.
- **858 rows share one of four stock photographs** — a generic oil bottle (237 + 224 rows), an "image coming soon" placeholder (208), a generic flacon (189) — spread across Dior, Armani, Gucci and Burberry. `ingest-cj-feed.mjs` rejects them by URL; a `remoteImageUrl: null` means "no image", never "use a placeholder".
- **`LAST_UPDATED` was 2026-07-29 on a feed delivered 2026-09-07** — six weeks stale on arrival. Same rule as every other feed here: the ids are durable, everything else decays.
- **The site 403s every automated request** — Node `fetch` with any UA, and `curl` gets 200. It is TLS fingerprinting, not headers or rate limiting. Stock and destination status are therefore **not checkable from here**.

## `Perfumania_com-Like_product_feed_Aug_2026-shopping.txt` shape (87 columns, 66 rows) — the second CJ feed, and NOT what was asked for

Delivered 2026-09-08 as `feedparfumania-shopping-20260908.zip`. CJ advertiser **17335854**, publisher
**101873278** (ours — the same publisher id the FragranceShop links carry, so tracking is genuinely
ours). Destination domain is `perfumania.com`, which matches the CJ approval **by domain**, so this
is the right merchant. Same 87-column TAB-delimited CJ schema as FragranceShop.

**It is the wrong catalogue.** "Like product feed" does not mean "similar products" — it is
Perfumania's own **house dupe line**, and it contains **zero designer stock**. All 66 rows are
in-house brands: Dylan Jeffries 16, Luka Milano 11, Bon Vivant 9, Mi Vida 7, Marc Olivetti 7,
Adrian Costa 5, Emotions Elixir 4, Desiree Celeste 4, Gia Lucca 3. No Chanel, no Dior, no Creed —
no third-party brand at all.

This matters because Perfumania was queued as a **second originals merchant**, the only route to the
26 references FragranceShop does not stock. This feed covers **none** of them. Read the delivered
`BRAND` column before planning work on a feed's assumed contents.

Four traps specific to this export:

- **`PRICE` is `0.00 USD` or empty on 53 of 66 rows; the real price is in `SALE_PRICE`.**
  `ingest-cj-feed.mjs` reads `parsePrice(r.PRICE)` — pointing it here prices 80% of the catalogue at
  **$0.00**, and Counterscent computes "Nx cheaper" from price. Use `SALE_PRICE`, falling back to
  `PRICE`, never the reverse.
- **No product declares an inspiration.** Grepping for "inspired by" / "impression of" /
  "reminiscent of" returns five hits and **all five are false positives** ("Inspired by the romance
  of Rome", "a lasting impression of understated elegance"). Every other dupe merchant here names its
  original in the product data; this one never does. A dupe listing needs that citation, so these
  rows cannot become listings without inventing the mapping — which is the one thing we do not do.
- **8 rows are two-bottle BUNDLES, not comparisons.** Titles read `Roman Prestige by Marc Olivetti
  and Eros Flame by Versace`, which looks like a dupe→original mapping and is not: the description
  says "we have bundled together two of our best-selling fragrances". It is a *merchandising* pairing
  and at most a hint, never a citation. 5 further rows are gift sets. Both kinds have an empty `SIZE`
  and a title ending `- Default Title`.
- **The prices defeat the premise.** `SALE_PRICE` runs **$65.00–$205.95**, most of it $100+, for a
  house dupe. Our existing dupes undercut the original several-fold; a $164.99 dupe of a ~$120
  designer bottle is *more expensive than the original*, so it would publish a negative saving.

Unlike FragranceShop (where `DESCRIPTION` is byte-identical to `TITLE` on every row), **every row
here carries a real description with a full three-tier note pyramid.** That is the seller's own copy
about the seller's own product, so it is attributable — but it is also exactly the input the
2026-09-08 score reform exists to distrust. Note also that `GTIN` is empty on all 66 rows, so there
is no external identifier to cross-check anything against.

### The storefront is a different animal — measured 2026-09-09, do not judge the merchant by this feed

**perfumania.com carries 4,380 products across 480 vendors.** This feed is **66 rows — 1.5% of it.**
Verified by full enumeration, not sampling: `/collections/all/products.json?limit=250&page=N`
paginates cleanly to 18 pages, and the total matches `sitemap_products_*.xml` exactly (4,380). Note
that the bare `/products.json` caps at 250 and silently ignores `since_id`, and the
`/search/suggest.json` endpoint is **fuzzy and unstable** — it returned Armani Code Profumo for a
query about YSL Tuxedo and then omitted it from a query for its own name. Enumerate; do not sample.

So the earlier line here — "zero third-party brands" — is true **of this export only**. The store
itself stocks Giorgio Armani (49 SKUs), YSL (54), Paco Rabanne (49), Azzaro (31), Jo Malone (21),
Parfums de Marly (8), Xerjoff (4), Kilian (3), Amouage (2), Maison Francis Kurkdjian (2) and ~470
other vendors of genuine designer stock.

**Against the 26 references FragranceShop does not stock, Perfumania covers 6:**

| Reference | Perfumania listing | Price |
|---|---|---|
| `armani-code-profumo` | Giorgio Armani — Armani Code Profumo Cologne (EDP, `GENDER_Men`) | $98.95 |
| `percival` | Parfums de Marly — Percival Cologne (EDP) | $229.95 |
| `angels-share` | Kilian — Angels' Share Unisex Fragrance (EDP) | $244.95 |
| `naxos` | Xerjoff — Naxos Perfume (EDP) | $219.95 |
| `wood-sage-sea-salt` | Jo Malone — Wood Sage & Sea Salt (Cologne) | $126.99 |
| `interlude-man` | Amouage — Interlude Cologne (EDP, `GENDER_Men` — the tag is what confirms it is the Man, not the Woman) | $299.95 |

**Three houses are carried at zero and always will be here**: Chanel (0 SKUs), Initio (0), Roja (0).
That is 9 of the 26 (`egoiste`, `sycomore`, `antaeus`, the four Initio, both Roja) permanently out of
reach from this merchant. The other 11 are houses Perfumania stocks but not that product.

**One flanker trap, caught in the checking:** `the-most-wanted` looks like a 7th hit and is not.
Perfumania stocks *The Most Wanted **Intense*** (EDP Intense and EDT) and *The Most Wanted **Parfum***
— never the base EDP our reference records. Stripping format words from the title to compare, which
is what the ingest does, turns "The Most Wanted Parfum Cologne" into "the most wanted" and matches it
to the wrong concentration. **This is the Viking/Aventus/Eternity Cologne mis-link in a new costume**:
a format word inside a product NAME. Whatever matches this merchant must compare concentration too.

### The storefront tags carry a full note pyramid — a source the feed does not have

**1,829 of the 4,380 products (41%), across 276 brands, carry `topnote_*`, `middlenote_*` and
`basenote_*` tags** in their storefront JSON — a structured three-tier pyramid, not prose. Example,
`armani-code-profumo-eau-de-parfum-spray-for-men-by-giorgio-armani`:

```
topnote_ Cardamom, topnote_ Green Apple, topnote_Green Mandarin
middlenote_ Lavender, middlenote_ Nutmeg, middlenote_Orange Blossom
basenote_ Amber, basenote_ Leather, basenote_Tonka Bean
```

This matters because the standing claim — "a CJ feed cannot fill this gap: feeds supply names, prices
and images, never note pyramids" — is about the **feed**, and stays true: the CJ export has no note
columns. The **storefront** is a different source and does carry them. A *declared* pyramid also
avoids the −10 imputed-split penalty from the 2026-09-08 score reform.

Two cautions before anyone builds on it. It is still **the seller's own data** about a product the
seller did not make, so it is attributable but not verified — the standing rule applies unchanged.
And the tags are dirty: leading spaces are inconsistent (`topnote_ Sea` vs `topnote_Bergamot`), so
trim before comparing.

### What was built from this, 2026-09-09 — the feed is no longer needed

`scripts/ingest-perfumania.mjs` reads the **storefront**, not this feed, and writes
`lib/data/pm-links.generated.ts` (123 deep links) and `lib/data/pm-offers.generated.ts` (price,
concentration, image URL, declared notes). `scripts/fetch-pm-images.mjs` then downloads only the
photographs we lack — 6 of them — into `public/images/fragrance-pm/`, and
`lib/data/references.ts` resolves `CJ_IMAGES ?? PM_IMAGES ?? FEED_IMAGES`. Reference image coverage
went **190 → 196 of 216**.

The crawl caches to `scripts/feeds/perfumania-storefront.json`, which is gitignored like everything
else here. `--refresh` re-crawls.

Two things that script encodes and this file should not be read without:

- **The image fetch sends `Accept: image/webp`, and that header is load-bearing.** Several masters
  are 2000×2000 PNGs of ~1.9 MB against an existing corpus averaging 33 KB. Shopify's documented
  format parameters (`?format=jpg`, `?fm=jpg`, `_900x` in the path) are all **ignored** on this
  endpoint; content negotiation is the only lever, and it takes 1,953 KB → 145 KB.
- **`wood-sage-sea-salt` has a 250×383 master** — real, but far below this merchant's usual
  1200–2048px, and not upscalable. It ships because a small real photograph beats none; replace it
  first if another live programme carries Jo Malone.

**Asking Perfumania for the full/designer catalogue feed is now optional rather than blocking.** It
would still be worth having — a feed is cheaper to refresh than a 4,380-product crawl, and carries
stock state the storefront JSON does not. CJ advertiser **17335854**.

## `irfe-20261004/IRFE-IRFE_PRODUCTS-shopping.txt` shape (87 columns, 20 rows) — the third CJ feed, and the cleanest one that unblocks nothing

Delivered 2026-10-04 as `irfe-shopping-20261004.zip`. CJ advertiser **IRFE** (**17213922**), publisher
**101873278** — ours, the same CID the FragranceShop and Perfumania links carry, so the tracking is
genuinely ours. Subscription **"IRFE PRODUCTS"**, subscription ID **322161**, CID **8058200**,
**DAILY** schedule. Same 87-column TAB-delimited CJ schema as the other two; field count 87 on every
one of the 20 data rows.

**It is a single niche HOUSE, and that is a merchant category this document has not had before.** Not
a reseller of other people's stock (FragranceShop, My Perfume Shop, Perfumania's storefront), not a
dupe house selling direct (Clone of Perfume, AromaPassions), not a discount originals retailer. IRFE
is a Paris house selling its own compositions under its own name: `BRAND` is `IRFE` on all 20 rows,
`PROGRAM_NAME` is `IRFE`, `PROGRAM_URL` is `irfe.com`.

**So it unblocks nothing, in either direction, and the reason is structural rather than a data
problem to solve.** It prices none of our 217 references, because it stocks nothing but its own
range. It cites no designer original, so nothing in it can become a dupe listing. And nothing in it
can be the *target* of a dupe listing either, because no dupe house we carry makes an IRFE
alternative — IRFE is not a bestseller the clone trade aims at. The string `irfe` appears nowhere in
`lib/` or `app/`, `17213922` is deliberately absent from every link-id registry, and both of those
are the intended end state, not a to-do.

### Three CJ feeds in a row have unblocked nothing, and the pattern is about the SUBSCRIPTION NAME

This is worth writing down as a finding rather than filed as three disappointments:

| # | subscription (`CATALOG_NAME`) | what it was queued as | what arrived |
|---|---|---|---|
| 1 | `CJ Product Feed` (FragranceShop) | an originals merchant | **an originals merchant.** 103 products, 252 ids. The one that worked |
| 2 | `Like product feed - Aug 2026` (Perfumania) | a second originals merchant | the merchant's own **house dupe line**, 66 rows, zero designer stock |
| 3 | `IRFE PRODUCTS` (IRFE) | a fragrance merchant | **a single house's own range**, 20 rows |

**A CJ subscription name describes the EXPORT, never the catalogue, and twice now it has read like a
promise about contents.** "Like product feed" does not mean "similar products" and did not contain a
designer bottle; "IRFE PRODUCTS" is accurate but says nothing about whether IRFE products are of any
use to us, which is the actual question. The habit to build is: **read `BRAND` and `PROGRAM_NAME`
off the delivered header before planning a single hour of work on a feed's assumed contents.** One
command does it — `node scripts/ingest-cj-feed.mjs --inspect --feed <path>` — and on this feed its
`BRAND: 1 distinct` line settles the whole question in the first ten seconds.

Note also the trap in `CATALOG_NAME` here, which is the one it is easiest to acquire by accident: on
this feed `PROGRAM_NAME` is `IRFE` and `CATALOG_NAME` is `IRFE PRODUCTS`, so the two nearly agree
and reading one for the other costs nothing. On the Perfumania export the identical habit names a
feed instead of a company. Identity comes off the `click-<publisherId>-<advertiserId>` segment of
`LINK` and nowhere else.

### THE CJ SCHEMA IS PORTABLE; THE TITLE GRAMMAR NEVER IS

The FragranceShop section already half-states this ("THE MERCHANT'S TITLE GRAMMAR IS LOAD-BEARING").
This feed is the clean proof, because the schema transferred perfectly and the title parsing failed
completely. Measured by running the shipped functions over the delivered rows, not by reading them:

- **`concentrationOf()` returns `unstated` on all 20 rows** — while every single row is an Eau de
  Parfum and says so in its title. The function keys off the **last `" - "`** in the title, because
  FragranceShop's grammar is `<Brand> <Name> <Gender tag> - <Format> <Size>`. **No IRFE title
  contains `" - "` at all** (0 of 20), so there is no format tail to read and the parse degrades to
  "unstated" rather than to a wrong answer. Degrading safely is the only good news here.
- **`productNameOf()` returns the whole title with `<p>` tags intact** on all 20 rows. `TITLE` here
  carries literal HTML: `IRFE HERITAGE <p>MA FRANCE FOLIE PARISIENNE<p>  Eau de Parfum Spray 100ml`.
  `productNameOf()` strips the gender tag and the format tail, and this feed has neither.
- **`decode()` expands `&amp;` and collapses whitespace. That is all it does** — it is not an HTML
  decoder and was never meant to be, so `<p>` survives it untouched.
- **`TITLE` is the only place size appears, always in ml, never oz** (20 of 20 state ml; 0 state oz).
  The `SIZE` column is **empty on all 20 rows**, as are `GTIN`, `MPN` and `GENDER`. FragranceShop's
  sizes needed snapping from oz to nominal ml; this merchant's are already nominal and in the wrong
  field. Two feeds, same column, opposite problems.

**`ID` is the durable field, as always, and this one is unusually good at it**: merchant-shaped and
human-readable (`100FRN-IRFE`, `50ROSE-IRFE`, `3ROSE-IRFE` — size prefix, fragrance code, house
suffix). 8 distinct fragrances in up to three sizes, plus two multi-bottle presentations, $10 for a
3 ml vial to $350 for a 100 ml EDP.

### `PRICE` and `SALE_PRICE` are inverted relative to Perfumania — so the column choice is a MERCHANT fact, not a format fact

| feed | `PRICE` usable | `SALE_PRICE` usable |
|---|---|---|
| Perfumania (66 rows) | 13 — `0.00 USD` or empty on **53** | the real figure |
| **IRFE (20 rows)** | **20 of 20** | **0 of 20 — empty throughout** |

A `PRICE ?? SALE_PRICE` fallback would read correctly on both of these by luck, and that is exactly
why it is still not the fix. **These two feeds are the two ends of a range, not a rule with one
exception.** On a feed where `PRICE` is list and `SALE_PRICE` is a live promotion, quietly preferring
either one changes every price on the site with nothing in the diff to say so — and this site
computes a user-facing "Nx cheaper" claim from price. `priceFieldReport()` in
`scripts/lib/cj-feed.mjs` therefore *measures* and `--inspect` *prints*; the caller decides, per
merchant, and writes the answer down. The general form: **a column's meaning is a per-merchant fact
even when the schema is shared, and nothing about "it is a CJ feed" tells you which column is
authoritative.**

### A SCOPE GAP IN `SHOP_EXCLUDE`, flagged rather than fixed — and it is latent, not live

`shopCandidates()` in `scripts/ingest-cj-feed.mjs` decides the founder's buy-link scope (EDP or
Parfum, over $100) and screens out presentations that are not the single boxed bottle a buyer expects.
Checked against the shipped regex, run over the delivered rows:

- **`SHOP_EXCLUDE` does NOT match `IRFE FRAGRANCE COLLECTION <p>MINI DOLLS GIFT COFFRET<p> EDP
  Splash Bottles 5 x 10ml`, the $320 five-bottle coffret.** `\bgift set\b` needs the words "gift
  set"; `\bset\b` needs the word "set"; **"coffret" contains neither.** Nor does `NOT_RETAIL_BOTTLE`
  match it. A five-bottle presentation at $320 would be read as a single $320 bottle.
- **On THIS feed the gap is unreachable, and saying so is the honest version.** The concentration
  gate runs one line earlier than `SHOP_EXCLUDE`, and `concentrationOf()` returns `unstated` for
  every IRFE row (above), so no IRFE row — coffret included — can enter shop scope at all. **The
  title-grammar failure is masking the regex gap.** Both are real; neither is currently firing.
- **Where it WOULD fire** is a merchant whose titles do use the `" - <Format> <Size>"` grammar and
  who sells a multi-bottle presentation worded as a *coffret*, *parure*, *collection*, *coffer* or
  *travel case* rather than a *set*. That is a plausible merchant, which is why this is written down
  instead of shrugged off.
- One asymmetry noticed in passing: **the two regexes disagree about `\bset\b`.** `SHOP_EXCLUDE` has
  it, `NOT_RETAIL_BOTTLE` does not. So `IRFE DISCOVERY SET` ($85) is caught by one and not the other.
  It is under $100 and out of scope anyway, so nothing turns on it here — but the divergence is not
  obviously deliberate.

**This is a scope question, not a bug to patch quietly.** Widening `SHOP_EXCLUDE` changes which
products the founder's own buy-link scope admits, on a live merchant, which is a decision rather than
a tidy-up. Flagged for the founder; nothing was changed.

### Images: 20 distinct URLs, no placeholder — and a different caveat from any feed so far

`IMAGE_LINK` is filled on all 20 rows with **20 distinct URLs**, all on irfe.com's own WordPress
uploads, and **no shared stock photograph at all** — the first CJ feed here with zero. (FragranceShop
shared four images across 858 rows.) That is the good half.

**The caveat is new and it is not staleness.** Several of the smaller-size rows point at filenames
that look like **colour-coded bottle or packaging shots** rather than photographs of the specific
juice: `white502-fr7-1.jpg`, `silver106-fr7.jpg`, `red105-fr7.jpg`, `black502-fr7-1.jpg`,
`gold105-fr7.jpg`. The pattern is consistent — one colour per fragrance across the 50 ml and 10 ml
rows, with the 3 ml vials on a separate `LC713xx-scaled.jpg` series and the 100 ml HERITAGE rows on
descriptively-named files (`Folie-Parisienne__Ingr7-fr7.jpg`). It may be that each fragrance simply
*has* its own bottle colour, in which case these are correct and specific. It may equally be a set
of generic coloured-bottle renders. **Nobody has looked at the bytes, and nobody should before there
is a reason to** — no image from this feed is wanted, because no listing from this feed is wanted.
Recorded so the question is asked rather than rediscovered. (Not downloaded: no request has been made
to irfe.com from here, deliberately.)

The general point stands unchanged and gains a third form: a feed's image URLs can be **dead**
(AromaPassions, all 230), **shared across unrelated products** (FragranceShop, 858 rows on four
files), or **live, unique, and possibly of the wrong thing**. Distinct and 200-OK is not the same as
correct.

### Attribution: pre-wrapped, and exactly ONE click traced

`LINK` is already an affiliate click URL, as on every CJ feed —
`https://www.anrdoezrs.net/click-101873278-17213922?url=<encoded irfe.com product URL>` — so there is
no link to build. Note the host is `anrdoezrs.net` here, not `dpbolvw.net`: **CJ rotates the click
domain, so match the `click-<PID>-<AID>` PATH and never the hostname.** Five hosts serve two
advertisers across the links already committed.

**The founder traced exactly ONE click, deliberately one and not twenty**: it 302s to
`cj.dotomi.com`, so the network is picking the click up and it is stamped against publisher
101873278. Record that as what it is — **one trace, of twenty links, by hand.**

**Enrolled, tracking, and paying remain three separate questions, and all three have failed on this
project before.** My Perfume Shop is approved, supplies a feed, shows payment status green, and every
one of its links lands on `closedMerchant.html`. A 302 into `cj.dotomi.com` answers the middle
question for one link; it says nothing about the other nineteen and nothing about whether the
programme pays on these clicks, which is a CJ dashboard check and stays a founder check — exactly as
it does for 16941446 and 17335854.

**Do not run `npm run check:links` to answer this.** Every check there is a real affiliate click, and
firing twenty sequential ones from one IP against a brand-new programme is a pattern a network can
read as fraud, with account termination rather than a warning as the penalty. These links are not
wired to anything, so there is nothing to check.

## `my-perfume-shop.csv` shape (35 columns)

- `aw_deep_link` — form `https://www.awin1.com/pclick.php?p=<pid>&a=3064149&m=106089`. **Dead.**
- `product_name` — brand is embedded here (`"Chanel Allure Homme Sport EDT"`), no separate brand column.
- `merchant_image_url` / `aw_image_url` — Shopify CDN URLs. `large_image` is empty.
- `search_price` + `currency` + `display_price` — merchant's selling price; `rrp_price` empty.
  Multiple rows per fragrance (size / concentration variants) at different prices, **with no
  dedicated size field** — so a row's price cannot be turned into a price-per-ml.
- No `in_stock`, no category, no RRP in this export.

## Caveats before wiring anything live

1. **My Perfume Shop is CLOSED FOR TRACKING — verified 2026-09-01.**
   Both link forms redirect to `https://awin1.com/closedMerchant.html?mid=106089&aid=3064149`:
   the feed's own `aw_deep_link` and a manually-built `cread.php` link with a `clickref`. The
   merchant's own product page returns 200, so the destination is fine — the Awin programme
   is not serving clicks. This is what the dashboard's **"link status offline"** means, and it
   is the field that decides whether we can earn. **Payment status showing green does not
   override it**: payment status only describes where money would be sent, not whether a click
   is tracked. Re-test with the check above; if the programme reopens the redirect will end on
   `myperfumeshop.com.au` instead of `closedMerchant.html`.
2. **This also constrains imagery.** The lawful basis for hosting bottle photographs is
   "supplied by an affiliate programme we are enrolled in, to promote that merchant" — which
   is weaker for a programme that no longer serves clicks. `scripts/fetch-dupe-images.mjs`
   enforces the rule going forward (image only where the listing has a working link); the 156
   reference images predate it and are a known open question, flagged in the project CLAUDE.md.
3. **Opulensi's prices are a discounter's prices**, not RRP — frame as "from £X", never "the
   original costs £X". They are also per-presentation: its only Armaf row is a £68.99 limited
   edition of a fragrance that street-prices near $40. Never feed a merchant price into the
   "Nx cheaper per ml" claim, and never quote a street price on a buy button.

   **Clone of Perfume is the documented exception, and only because of what it is.** It is the
   brand's own direct store — there is nowhere else to buy The CLONE — so its price *is* the
   street price and inventing a separate `priceUsd` would be less accurate, not more careful.
   Those nine listings therefore take `priceUsd` from the merchant (the live page's figure, not
   the feed's). The test is "is this the only seller of this product?", not "is this a nice feed":
   apply it per merchant and write down the answer, as `lib/dupes-data.ts` does for these.

   **AromaPassions is the second merchant to pass that test**, on identical ground: its own direct
   store, its own line, nowhere else to buy it — and emphatically *not* because its feed is good,
   since that feed is the worst here. Its 14 listings take `priceUsd` from the live page. The 50ml
   figure is the one recorded, because it is the more conservative of the two live sizes: the 100ml
   works out cheaper per ml, so quoting the 50ml understates the saving rather than overstating it.
4. **Never convert currency with a hardcoded rate.** An unsourced FX rate goes stale silently,
   and on a buy button it is stale one click away from the page that disproves it. Store and
   display the merchant's own currency.
5. Match feed rows to `lib/data/houses/*.ts` references by brand + name **and** concentration +
   bottle size — picking the wrong variant row picks the wrong price.
