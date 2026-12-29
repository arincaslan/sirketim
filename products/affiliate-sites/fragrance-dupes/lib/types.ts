export type SillageLabel = "Intimate" | "Moderate" | "Strong" | "Beast Mode";

export interface FragranceNotes {
  top: string[];
  heart: string[];
  base: string[];
}

/** 0-10 editorial facet ratings, used for the radar chart. Not lab-measured
 *  data - an editorial estimate, same convention as the quiz-scoring pattern
 *  already used in fragrance-store-3's lib/quiz.ts. */
export interface FacetScores {
  freshness: number;
  sweetness: number;
  warmth: number;
  woodyDepth: number;
  longevity: number;
  sillage: number;
}

export interface ReferenceFragrance {
  slug: string;
  name: string;
  brand: string;
  family: string;
  notes: FragranceNotes;
  facets: FacetScores;
  longevityHoursRange: [number, number];
  sillageLabel: SillageLabel;
  priceUsd: number;
  bottleMl: number;
  concentration: string;
  /**
   * Set when the HOUSE publishes no note pyramid for this fragrance, only a
   * flat list, so the top/heart/base split in `notes` is ours. Louis Vuitton
   * is the case that forced it (2026-12-18): it lists "key notes" and never
   * tiers, and every database we can read lists its fragrances flat too.
   * Founder's decision: split them ourselves, and say so plainly on the page.
   *
   * `notesListedBy` names who lists the notes themselves (the notes are
   * sourced, only their tiers are ours). Absent means the pyramid was
   * published by the house or by independent sources that agree on the tiers.
   *
   * It has the same consequence as DupeCandidate.pyramidSource "imputed": any
   * match score against this reference rests on our split, so
   * lib/verification.ts subtracts the same 10 points (once, never twice).
   */
  imputedPyramid?: { notesListedBy: string[] };
  /** Flat, UNTIERED ingredient/INCI list, when sourced - unlike `notes`, this
   *  has no top/heart/base split. Compared to DupeCandidate.ingredients as
   *  plain Jaccard overlap in lib/similarity.ts. Optional and, as of
   *  2026-09-08, unset on every reference; see that file for how its absence
   *  degrades (the formula falls back to its pre-ingredient weighting rather
   *  than scoring a missing list as zero overlap). */
  ingredients?: string[];
  /** Buy-the-original link. Added for the marketplace pivot (MARKETPLACE-PLAN.md
   *  §1): COUNTERSCENT earns on originals too, not just dupes, so every reference
   *  needs its own outbound link. Optional - a reference with no enrolled
   *  program simply renders no buy action. */
  affiliateLinkId?: string;
  /**
   * Licensed product photograph, when one exists.
   *
   * Deliberately empty for every entry right now. A perfume bottle is
   * protected trade dress, so there are exactly two lawful ways to fill this
   * and neither is available yet: imagery supplied by the affiliate program
   * we enrol in (the normal route - networks provide product shots to
   * affiliates for this purpose), or a photo we take ourselves of a bottle we
   * own. Generating a bottle render is not a third option and is ruled out by
   * departments/web-development/CLAUDE.md's trademark caution; nor is reusing
   * a retailer's photo without a licence.
   *
   * Until then components fall back to a generated note signature - see
   * lib/fragrance-visual.ts and components/fragrance/fragrance-image.tsx.
   */
  imageUrl?: string;
}

/**
 * A seller listing dupes on COUNTERSCENT. Producers are first-class as of the
 * marketplace pivot (MARKETPLACE-PLAN.md §3) - previously a dupe's `brand`
 * string was the only trace of who made it, which cannot carry subscription
 * state, an approval queue, or a producer-branded browse page.
 *
 * `isHouse` marks COUNTERSCENT's own fragrance line: no subscription, no approval
 * workflow, and it sells on margin rather than affiliate commission.
 */
export interface Producer {
  slug: string;
  name: string;
  blurb: string;
  isHouse?: boolean;
}

/**
 * How much independent checking stands behind a listing's declared data.
 *
 * Added because the comparison score is computed from data the producer
 * self-reports (notes, facets) - see lib/verification.ts for the standard
 * this drives. "verified" is earned by editorial review, never defaulted to,
 * and "flagged" is a hard gate: a flagged listing cannot render live
 * regardless of subscription tier.
 */
export type VerificationStatus = "declared" | "verified" | "flagged";

/** Currencies merchants quote in. Never converted between — see MerchantOffer.price. */
export type Currency = "USD" | "GBP" | "EUR" | "AUD";

/**
 * One retailer's offer of one product: their price, their link, their name for
 * it. A listing carries an array of these because the same fragrance is sold
 * by several retailers at several prices, and the buyer picks.
 *
 * REPLACED the singular `merchantListing` + a listing-level `affiliateLinkId`
 * on 2026-09-01. The old shape allowed exactly one retailer, which forced the
 * UI to explain in prose why the one price it showed differed from the per-ml
 * figure beside it. With several offers on screen that explanation is
 * unnecessary: prices obviously differ between retailers, so showing them side
 * by side says it without a paragraph.
 *
 * `price` is the retailer's own figure in the retailer's own currency and is
 * NEVER converted. A hardcoded FX rate would be unsourced and would go stale
 * silently — and on a buy button it would be stale one click away from the page
 * that disproves it. This is also why offers are not sorted by price: ranking
 * £19.99 against $34.00 is an FX claim, and we do not have a sourced rate to
 * make it with. They render in authored order and nothing is labelled cheapest.
 *
 * `affiliateLinkId` is optional and its absence is meaningful: it means we are
 * not enrolled with that retailer, or are enrolled but their programme does not
 * track. Such an offer still renders — as a price with no button — because
 * "three retailers sell this, we can only link one" is useful and honest.
 */
export interface MerchantOffer {
  /** Retailer's display name, as a buyer would recognise it. */
  merchant: string;
  /** The retailer's own product title, verbatim from their feed. Kept
   *  unedited: it is what identifies which variant the price belongs to. */
  productName: string;
  /** The retailer's product page. Recorded so the claim is checkable; it is
   *  NOT what we link to — outbound clicks go through the affiliate network. */
  productUrl: string;
  price: number;
  currency: Currency;
  /**
   * Key into `affiliateLinks`. Absent = no working programme with this
   * retailer, so no buy button. Never point this at a merchant whose links
   * have not been traced end to end (see scripts/feeds/README.md).
   */
  affiliateLinkId?: string;
  /**
   * Whether the retailer had it in stock when last checked. `false` suppresses
   * the buy button; the row still renders, saying it is out of stock.
   *
   * Set from `node scripts/check-affiliate-links.mjs`, which reads the
   * merchant's own schema.org availability. **Do not take this from a product
   * feed.** The Awin feed said `in_stock=1` for the Armaf limited edition while
   * the live Opulensi page said `OutOfStock` — feed stock is a snapshot and
   * goes stale, the product page is the truth.
   *
   * Undefined means unchecked, and renders a button: we cannot re-verify every
   * offer continuously, and a link that is merely unchecked is not known-broken.
   * That is a deliberate trade — re-run the checker when it matters.
   */
  inStock?: boolean;
}

export interface DupeCandidate {
  slug: string;
  referenceSlug: string;
  name: string;
  brand: string;
  /** Which Producer lists this. See `PRODUCERS` in lib/producers.ts. */
  producerSlug: string;
  notes: FragranceNotes;
  facets: FacetScores;
  /**
   * The dupe's OWN olfactive family. Required, not optional: before this
   * field existed, computeSimilarity's familyBonus was hardcoded to 1
   * because there was nowhere on this type to compare against
   * reference.family at all - see lib/similarity.ts. For every one of the
   * 79 fixture listings this equals the paired reference's own family, which
   * is exactly the assumption the old hardcoded bonus relied on ("dataset
   * only pairs same-family candidates today") - it now lives here as data
   * instead of as an assumption baked into the formula. A future listing
   * whose composition genuinely sits in a different family than its
   * reference should say so here and take the partial credit in
   * CROSS_FAMILY_CREDIT rather than the full 15%.
   */
  family: string;
  /** Flat, UNTIERED ingredient/INCI list, mirroring
   *  ReferenceFragrance.ingredients. Sourced the same way every other claim
   *  on a listing is - the merchant's own page or the producer's own
   *  submission, never invented. */
  ingredients?: string[];
  /**
   * Whether this listing's top/heart/base split came from the merchant's or
   * producer's own published pyramid ("declared"), or was invented by us
   * from an untiered flat list ("imputed") - see the project CLAUDE.md's
   * "THE SPLIT IS OURS" sections and the AromaPassions/Clone of Perfume
   * batch headers in lib/dupes-data.ts. Required, not optional: the -10
   * imputed-pyramid penalty in lib/verification.ts needs every listing to
   * make an explicit claim, and letting it silently default in either
   * direction would undermine exactly the honesty that penalty exists for.
   *
   * A PRODUCER SUBMISSION DOES NOT DEFAULT TO "declared", and the earlier
   * wording here said it did. Filling in three tier fields on our private form
   * is not the same act as a merchant publishing a pyramid on their own
   * product page, even though both produce three tiers. The merchant's is
   * public, was written for buyers rather than for our formula, and can be
   * checked by anyone; the producer's is unverifiable, written by someone who
   * knows how we score, and costs nothing to shade. Treating them alike would
   * have let every self-service listing skip a 10-point penalty that 47 of our
   * 79 merchant listings carry - a paying subscriber starting up to 10 points
   * ahead for a reason that has nothing to do with the fragrance. See
   * `pyramidBasis` below for what a producer listing must carry instead.
   */
  pyramidSource: "declared" | "imputed";
  /**
   * Evidence that a "declared" split is genuinely the seller's own published
   * one, in the same shape and for the same reason as `pairingBasis` above:
   * record who claims what, in their words, and where a reader can check it.
   *
   * REQUIRED ON A PRODUCER LISTING THAT CLAIMS "declared" - enforced by a
   * build-time guard in lib/dupes-data.ts. The bar it encodes is that the same
   * pyramid is published where the producer's own buyers see it, which turns
   * "what they told us" into "what they tell everyone". A producer is free to
   * publish a flattering pyramid; they are not free to publish one privately
   * to us and a different one to the people buying the bottle.
   *
   * NOT required on the 79 merchant listings, and that is not favouritism: we
   * only ever learned those pyramids BY reading a public page or feed, so the
   * evidence is what produced the classification rather than a check added
   * after it. Recording it retroactively for the 32 declared merchant listings
   * is owed work, not a blocker - until then the asymmetry is that ours are
   * evidenced by provenance and theirs by citation.
   *
   * A HUMAN RECORDS THIS, NEVER THE EXPORTER. Marking a listing "declared"
   * lifts a 10-point penalty, which makes a claim STRONGER, and the control
   * floor for this programme is that automation may always take something down
   * or weaken a claim and may never put one up or strengthen it. A fetcher
   * that decided this by pattern-matching a Shopify page would be exactly that
   * - and would fail silently the first time a store sits behind a bot
   * challenge, which is already true of one merchant here.
   */
  pyramidBasis?: {
    /** Who publishes it, e.g. "Producer's own product page". */
    source: string;
    /** Their words, short enough to quote - the tier labels and notes as the
     *  page states them, so a reader can compare without following the link. */
    quote: string;
    /** Where a reader can check it. Required here, unlike on pairingBasis:
     *  an unverifiable citation is not evidence, and this one lifts a penalty. */
    url: string;
    /** ISO date the reviewer looked. A page can change after approval, so the
     *  claim is "this was published on this date", never "this is published". */
    checkedOn: string;
  };
  /*
   * `founderOverride?: { score; note; date }` WAS HERE, REMOVED 2026-09-18.
   *
   * It was a human editorial override of the published score and the only way
   * a listing could publish above the 95% structural ceiling. The founder
   * removed it while it was still unused, so no data migration was needed and
   * no published number changes.
   *
   * Do not reintroduce it as a field on the candidate. If a personally-worn
   * opinion is ever worth publishing, it is a piece of WRITING with a byline -
   * the verdict prose already on every listing - not a number that silently
   * outranks the formula the methodology page publishes. The moment it is a
   * number, a reader has no way to tell it from a computed one.
   */
  longevityHoursRange: [number, number];
  sillageLabel: SillageLabel;
  priceUsd: number;
  bottleMl: number;
  concentration: string;
  /** House products only: real production cost per bottle, used for margin
   *  reporting. Never rendered to buyers. */
  costUsd?: number;
  verdict: string;
  /**
   * Licensed product photograph, when one exists. Same constraint as
   * ReferenceFragrance.imageUrl above — a bottle is protected trade dress, so
   * this may only hold imagery supplied by an affiliate programme we are
   * enrolled in, or a photo of a bottle we own.
   *
   * Do NOT set this by hand. It is merged in from
   * lib/data/dupe-images.generated.ts, written by scripts/fetch-dupe-images.mjs,
   * which will only take an image for a listing whose merchant programme
   * actually tracks — because the licence rides on the affiliate relationship,
   * not on the picture. Hand-setting it is how a photograph from a closed
   * programme, or from a retailer we have no relationship with at all, ends up
   * shipped with nothing in the diff to say where it came from.
   */
  imageUrl?: string;
  /**
   * Why this listing is presented as an alternative to `referenceSlug` at all.
   *
   * The pairing is the single most consequential editorial claim on the page —
   * everything else (the score, the note diff, the price-per-ml) is downstream
   * of "these two are comparable". Until 2026-09-02 that claim rested entirely
   * on our own say-so, which is the weakest possible footing for the one thing
   * a reader is here to check.
   *
   * It turns out most of it does not have to. Retailers state the pairing
   * themselves — Opulensi sells Barakkat Rouge 540 at a URL ending
   * `inspired-by-baccarat-rouge-540`, and describes Bint Hooran as
   * `Inspired by "Good Girl"`. Quoting that is both stronger evidence and more
   * honest: it shows the reader who is claiming what.
   *
   * Recording it also makes disagreement visible. Bint Hooran is the case that
   * proves the point — the retailer claims the pairing and then publishes a
   * note list for it that shares almost nothing with Good Girl. That
   * contradiction is worth surfacing, and it can only be surfaced if the claim
   * and its source are stored rather than silently absorbed into our own voice.
   *
   * Absent means the pairing is our own editorial judgement, which is
   * legitimate but weaker. Say so rather than inventing a citation.
   */
  pairingBasis?: {
    /** Who makes the claim, e.g. "Opulensi product listing". */
    source: string;
    /** Their words, verbatim and short enough to be quoted in the UI. */
    quote: string;
    /** Where a reader can check it. */
    url?: string;
  };
  /**
   * Where this can actually be bought, one entry per retailer.
   *
   * At least one entry is expected on every third-party listing and it is how
   * the listing's existence is checkable: this array was once emptied because
   * it held product names that did not exist, attributed to real companies.
   * The fix was not "be more careful" — it was to require a third-party source
   * per listing and record it in the data, so a reviewer can verify a name
   * without taking our word for it. Each offer's `productName` and
   * `productUrl` are that record.
   *
   * An offer's `price` is a retailer's price for one presentation and is a
   * different figure from the listing's `priceUsd`, which is a typical street
   * price driving the per-ml comparison. They are deliberately separate: My
   * Perfume Shop lists Club de Nuit Intense Man at $129 and Opulensi's limited
   * edition runs GBP 68.99, against a street price near $40. Feeding a
   * retailer's price into "Nx cheaper per ml" would corrupt that claim.
   *
   * House products have no offers — they route to our own buy flow, which does
   * not exist yet, and say so rather than rendering a button.
   */
  offers?: MerchantOffer[];
  /**
   * Defaults to "declared" when absent - see lib/verification.ts. Every
   * fixture listing in lib/dupes-data.ts is implicitly "declared" (none of
   * this data has actually been independently checked against a real
   * product), which is honest: this field exists to stop unverified
   * self-report from silently reading as more trustworthy than it is, not to
   * retroactively certify demo data as verified.
   */
  verificationStatus?: VerificationStatus;
}

/**
 * A review written by a buyer, distinct from the editorial `review` MDX
 * content type (content/review/*.mdx) which the content department writes.
 * See MARKETPLACE-PLAN.md §2/§3.
 *
 * `status` exists because moderation policy is still an open question
 * (MARKETPLACE-PLAN.md §5) - the type supports a pre-moderation queue whether
 * or not the eventual policy uses one. Only `approved` reviews render.
 */
export type ReviewStatus = "pending" | "approved" | "rejected";

export interface CustomerReview {
  id: string;
  /** Slug of the dupe or reference fragrance being reviewed. */
  targetSlug: string;
  author: string;
  /** 1-5 whole stars. */
  rating: number;
  body: string;
  /** ISO date. */
  createdAt: string;
  /** Whether the purchase behind this review could be confirmed. Always false
   *  today: the site only redirects to someone else's checkout, so it cannot
   *  yet verify a purchase happened (MARKETPLACE-PLAN.md §5). */
  verifiedPurchase: boolean;
  status: ReviewStatus;
}
