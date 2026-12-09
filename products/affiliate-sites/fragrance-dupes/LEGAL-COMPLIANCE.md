# Counterscent legal compliance register

Written 2026-11-01, in the change that made the site's policies bilingual and
added the consent banner, account deletion and the rest of the list below. It
covers both origins: the catalogue (`counterscent.com`, this project) and the
producer console (`producers.counterscent.com`,
`../counterscent-producers/`).

**NOT REVIEWED BY A LAWYER.** Every policy text here was written by an agent
from the code and from published law, and binds people the moment it is
deployed. Section 4 lists what a lawyer has to look at first.

**Founder decisions recorded the same day (2026-11-01, second round):**
the privacy and cookie notices name **Counterscent** as data controller (veri
sorumlusu), not the registered company - see section 4 for the risk; every
policy is listed on one bilingual page, `/legal`; anyone signing in to the
console for the first time must read and accept the policies before anything
else opens; and no image is removed - image licences live only in
`IMAGE-LICENSES.md`.

**Every sentence in a policy is a claim about code.** The table in section 1
names the file that makes each claim true. Change the code and the policy in
the same commit, in BOTH languages, or one of them becomes false.

---

## 1. The sixteen items

| # | Item | State | Where |
|---|---|---|---|
| 1 | Privacy policy | Done, EN + TR. Rewritten: the old one said there were no accounts, that fonts came from Google and that analytics ran without asking - all three false. TR doubles as the KVKK aydınlatma metni (Art. 10). | `app/privacy/page.tsx`, `app/tr/gizlilik/page.tsx` |
| 2 | Terms of use | Done, EN + TR. Contracting party is now the registered company. Turkish prevails for people in Türkiye. | `app/terms/page.tsx`, `app/tr/kullanim-kosullari/page.tsx`, canonical `PRODUCER-TERMS.md` |
| 3 | Refund policy | Done, EN + TR on one page, on the console where the purchase will happen. States that no paid plan can be bought yet. | `counterscent-producers/src/routes/refunds.ts` (`/refunds`, Turkish at `/refunds#tr`) |
| 4 | Cookie policy | Done, EN + TR. Every row is a real name in the code. | `app/cookies/page.tsx`, `app/tr/cerez-politikasi/page.tsx` |
| 5 | Cookie consent banner | Done. GA4 is now **opt-in**: the script is not loaded until "Allow", Decline is equal weight, GPC counts as decline, "Cookie settings" in every footer reopens it. Verified in Chromium: zero Google requests before a choice, after Decline, and with GPC. | `components/kit/ConsentBanner.tsx`, `components/kit/Analytics.tsx`, `lib/consent.ts` |
| 6 | Collect only needed data | Done. IP addresses in the console's rate-limit table are now an HMAC, never the address (verified: no clear IP in `RateLimit` after hits). The account-deletion audit row carries no email. The sign-in email states why it was sent. | `counterscent-producers/src/lib/rate-limit.ts` `ipBucketKey()` |
| 7 | Audit third-party SDKs | Done - section 2. The built HTML loads no third-party resource at all; the only one is GA4, after consent. | - |
| 8 | Remove dark patterns | Done. (a) Free-tier producers can now withdraw their own listing - before, one click put a listing up and an email was needed to take it down. (b) Consent banner has no pre-ticked or nudged option. (c) Both new confirmation checkboxes are never pre-ticked. | `counterscent-producers/src/lib/producer.ts` `mayWithdrawSelf()`, `lib/plans.ts` |
| 9 | Remove hidden fees | Done. Pricing note and refund policy say: renews automatically, USD, tax/VAT added by the payment provider shown before paying, no setup/cancellation fee. Deleting an account is refused while a paid subscription is in force, so the delete button cannot leave something billing. | `components/producers/pricing-table.tsx`, `routes/refunds.ts`, `routes/delete-account.ts` |
| 10 | Remove fake reviews | Already clean, re-checked: `REVIEWS` is `[]`, no `AggregateRating` anywhere, the review form says nothing is saved. | `lib/reviews.ts`, `lib/jsonld.ts` |
| 11 | Remove unsupported claims | Done. "Most producers" badge -> "Our suggestion" (no producer has ever bought a plan). Five plan features that do not exist yet now say "(not built yet)": click counts, per-listing click data, edit requests, conversion data, queue priority. Console meta description no longer says "producers we have already spoken to". | `lib/plans.ts`, `components/producers/pricing-table.tsx`, `app/producers/page.tsx` |
| 12 | Alt text | Audited, nothing missing. Product photos: "`<name>` by `<brand>`". Mood images: descriptive alt. Decorative images and the hero video: `alt=""` + `aria-hidden`. Logo SVG aria-hidden beside a text wordmark; radar chart has `role="img"` + a summary label. | - |
| 1b | Policies easy to find, and accepted at sign-up | Done. `/legal` lists every policy in both languages and is linked first in the footer (both columns) and from the console. The console sign-in page shows the policies before an address is typed. Every account, email or Google, is sent to `/console/accept` until it ticks three unticked boxes (terms incl. refunds; privacy + cookie notice read; 18+); the acceptance is recorded in `AuditEvent` with `policyVersion`, and bumping `POLICY_VERSION` makes everyone accept again. Declining leaves only sign-out and account deletion. Tested through the router against Postgres, 20/20. | `app/legal/page.tsx`, `counterscent-producers/src/routes/accept.ts`, `src/lib/policy-acceptance.ts`, `src/index.ts` |
| 13 | Age consent for kids' data | Done. Policies: producer accounts are 18+; the catalogue does not knowingly collect children's data; under-16s are asked not to allow analytics. Console: sign-in page says 18+; creating a company needs an unticked "I am 18 or over and authorised" box, recorded with the terms version in the audit row. Self-declaration, not ID checks - we should not hold identity documents. | `counterscent-producers/src/routes/company.ts`, `routes/sign-in.ts` |
| 14 | Unsubscribe link | Not applicable, and stated rather than faked. The only email is the sign-in link, a transactional message the recipient requested; Law 6563 and CAN-SPAM unsubscribe rules cover commercial messages. The email now says it is a service message, that we send no marketing, and why it arrived (EN + TR). If marketing is ever sent: prior opt-in, İYS registration, working unsubscribe in every message. | `counterscent-producers/src/lib/mailer.ts` |
| 15 | Licence of stock images | Done. There are no stock photos. Every image source and its licence is recorded in ONE file, `IMAGE-LICENSES.md` (founder instruction: licences live in one place). No image was removed. | `IMAGE-LICENSES.md` |
| 16 | Data deletion option | Done. `producers.counterscent.com/console/delete`: deletes the user, sessions, linked Google sign-in and pending links immediately; withdraws listings and clears the company contact if it was the last account; keeps listing history and audit rows (disclosed, ≤10 years). Linked from the console footer, the accounts page and both privacy notices. Tested against a real Postgres (31/31 checks). | `counterscent-producers/src/routes/delete-account.ts` |

## 2. Third-party audit (what runs, what it receives)

| Party | Where | What it receives | When | Basis |
|---|---|---|---|---|
| Google Analytics 4 | catalogue | page, referrer, browser/device, approximate region; IP truncated; **no cookie** (`client_storage: 'none'`) | only after "Allow" | consent |
| Cloudflare | both origins (hosting) | IP, user agent, requested URL; may set `__cf_bm` | every request | legitimate interest (delivery, security) |
| Neon (Postgres + object storage, US) | console | accounts, companies, listings, photos, audit rows, hashed rate-limit keys | when a producer uses the console | contract |
| Hostinger (Email API) | console | recipient address + sign-in link; a copy lands in our Sent folder | when a sign-in link is requested | contract |
| Google sign-in | console | Google's account id, verified email, name | only if the producer presses "Continue with Google" | contract |
| Awin, CJ | catalogue outbound links | nothing from us; the visitor's browser reaches them after clicking a buy link and they set their own cookies | after a click | their own policies |

Checked in the built output, not the source: no `<script>`, `<img>`, `<link>` or
font request in any `out/**/*.html` points at a third party. Fonts are
self-hosted by `next/font`. The `fonts.googleapis.com`/`typekit` strings in the
JS bundle are Next.js framework internals, not requests. Payment providers:
none connected. Deliberately NOT installed: CJ's `am.js` (impression tracking,
see `CLAUDE.md`), any ad or retargeting pixel.

## 3. What a person must do (not code)

1. **Deploy the console - DONE 2026-12-10**, version `9d334a87`. The 2026-11-01 changes had never been deployed: the live Worker was still `e3169bd9` of 2026-09-24, so for five weeks `/console/delete` and `/console/accept` answered 404 while both privacy notices pointed people at account deletion. Verified from outside after the deploy: both now 302 to `/sign-in` (auth gate), `/refunds` carries the Turkish section, `/sign-in` links the policies. Production schema was checked first (read-only): last migration `20260920170000`, `AuditEvent` columns match the acceptance insert. **Not verified end to end in production:** an actual acceptance or deletion by a signed-in producer (tested 20/20 and 31/31 against a local Postgres on 2026-11-01). **Still broken, not legal:** the three `MEDIA_*` secrets are not set on the production Worker, so a producer still cannot submit a listing (see `HANDOFF.md`, 2026-09-24).
2. **KVKK Art. 9 standard contracts** with Cloudflare, Google, Neon and Hostinger (and check Awin/CJ), and notify each signed one to the KVKK Authority within five business days. Use the Board's **controller-to-processor** template unchanged (the Regulation forbids edits), sign it validly (the Authority has said an ordinary e-signature may not suffice) and notify through the Authority's standard-contract notification module. **The privacy notices said this was "in progress" until 2026-12-10; nothing had been started, so they now say plainly that the contracts are not yet signed with every provider.** Each signed contract is a one-paragraph update to section 5 of both notices. No provider was found (2026-12-10 search) to publish a ready KVKK standard contract of its own; global providers often resist signing one, so expect this to take correspondence.
3. **VERBİS**: check whether the company must register (thresholds and exemptions depend on employee count, balance sheet and whether processing special-category data is the main activity). Not assessed here.
4. **Company identity, and Law 6563 (founder decision 2026-12-10: not published yet).** The Regulation on Service Providers and Intermediary Service Providers in Electronic Commerce, Art. 5, requires the service provider to make its trade name, **MERSİS number, registered address, contact details and KEP address** easily and permanently accessible. The terms and footer carry the trade name (IGDIR İNŞAAT MADENCİLİK TUR. SAN. TİC. A.Ş.); the other three are **not on the site** and none of them is recorded in this repo. Nothing was invented to fill the gap. When the founder supplies them they go in `lib/site.ts` (as `LEGAL_ADDRESS` etc.), rendered on `/contact`, the footer and both privacy notices. Until then this is an open exposure, not a resolved item.
5. **GA4 settings**: confirm data retention is 2 months (the GA4 default for a new property, and what the policies promise as "the shortest period Google Analytics offers") and that Google signals are off. GA4 does not log or store IP addresses, so the "truncated" wording is conservative rather than false.
6. **Hostinger Sent folder - RECURRING, every three months.** The send API saves a copy of every sign-in email to `INBOX.Sent` and has no option to stop it (Hostinger SDK docs; `counterscent-producers/src/lib/mailer.ts`). Since 2026-12-10 both privacy notices promise these copies are **deleted at least every three months**, which only a person makes true: in webmail, search the Sent folder for the subject **"Sign in to Counterscent"** and delete what is there. Automating it was considered and rejected for now: it would exercise the token's delete rights on the business inbox from code that cannot be tested before it ships. First due by **2027-03-10**.
7. **OpenArt licence**: checked 2026-12-10, see `IMAGE-LICENSES.md` section 3. The six assets were made on a Plus plan (commercial use granted). **The account is on the free plan now, so nothing new generated on it may be used here.**
8. **Refund window**: 14 days is a founder decision; Paddle's guidance expects 30. Unchanged here.

## 3a. What the 2026-12-10 pass changed (code)

- **No price inside any buy button** (founder decision). Prices were September/October snapshots (`lib/price-dates.ts` holds the read date per retailer) and nothing refreshes them, so a button reading "Buy for $77.95" was a price claim about a page that may have charged something else. Buttons now read "Buy at <retailer>"; prices sit in captions that say the month they were read; "Nx cheaper" sentences and the dupe-finder list say the same.
- **The empty-state buy link on the dupe finder** read "Buy Obsession - $76": our own approximate retail figure, on a link to a discounter charging $21.95, with no disclosure. Now no price, plus a one-line affiliate disclosure.
- **Affiliate disclosure next to the buy buttons on every `/fragrance/<slug>` page.** Before, those 227 pages disclosed affiliate income only in the site footer, which the FTC's endorsement guidance (16 CFR 255) does not treat as clear and conspicuous.
- **Privacy notices, both languages**: the Art. 9 sentence (item 2), the Sent-folder sentence (item 6) and a new retention line for it; "we count clicks on each listing" corrected to "not recorded yet" (`ClickEvent` exists in the schema and nothing writes it).
- **`/originals` footer** attributed every price on the page to FragranceShop; Perfumania's are on it too.
- **Console `POLICY_VERSION` bumped to 2026-12-10**, so every producer accepts the corrected privacy notice.

## 4. What a lawyer should look at first

- **The data controller is named as "Counterscent", a brand, not a legal
  person** (founder instruction 2026-11-01). KVKK Article 10 requires the notice
  to state the controller's identity, and Article 18 fines a failure to inform.
  Whether a brand name with a contact address satisfies that, while the terms
  and footer name IGDIR İNŞAAT MADENCİLİK TUR. SAN. TİC. A.Ş. as operator and
  contracting party, is the first question for a lawyer. Reversal is one
  constant: render `LEGAL_ENTITY` instead of `DATA_CONTROLLER` (`lib/site.ts`).

- Governing law and venue for producers outside Türkiye (`PRODUCER-TERMS.md` §15).
- Whether relying on standard contracts (section 3.2) covers every transfer, and the wording of both privacy notices on it.
- Whether the retention of listing history and audit rows after account deletion (≤10 years, legal-claims basis) is proportionate, and whether past audit rows containing an email should be pseudonymised on deletion.
- The consent banner's wording against the KVKK Board's cookie guidance (2022) and ePrivacy for EEA visitors.
- Consumer-law exposure: the site sells nothing to consumers today; producers are businesses. Revisit if that changes.
- **Comparative advertising and "imitation" framing - the structural question, raised 2026-12-10.** EU Directive 2006/114 Art. 4(g), and the matching rule in Türkiye's Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği, bar comparative advertising that presents goods "as imitations or replicas" of goods bearing a protected trade mark (the CJEU applied it to smell-alike comparison lists in L'Oréal v Bellure, C-487/07). This site pairs named designer fragrances with cheaper alternatives and earns commission when a reader buys either side. Whether a third-party publisher's comparison falls under that rule, and whether "alternative" rather than "copy" wording is enough, is not something code can settle. It is the question with the largest downside here, because the remedy would be to the format rather than to a sentence. Nothing on the site claims a product "smells identical" (checked 2026-12-10).
- **The 74 My Perfume Shop photographs** (founder decision 2026-11-01, reconfirmed 2026-12-10: they stay). Our own rule is that the licence rides on a live affiliate relationship, and that relationship ended 2026-09-01. Worth a lawyer's view on whether the merchant's original feed licence survives the programme closing.
