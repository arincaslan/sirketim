import type { ReferenceFragrance } from "@/lib/types";

/**
 * Louis Vuitton. See lib/data/references.ts for data-accuracy caveats.
 *
 * LOUIS VUITTON PUBLISHES NO NOTE PYRAMID, AND EVERY ENTRY HERE SAYS SO.
 * Its product pages list "key notes" and never say which open, which carry the
 * heart and which stay. Parfumo lists every LV fragrance flat too (checked for
 * 23 of them on 2026-12-18), and Fragrantica, Basenotes and louisvuitton.com
 * itself refuse automated reads. Under the catalogue's normal rule these could
 * never be added. Founder's decision, 2026-12-18: tier the notes ourselves
 * and state plainly on every page that the split is ours, not the house's.
 * That is what `imputedPyramid` does; see lib/types.ts, the notice in
 * app/fragrance/[slug]/page.tsx, and the 10-point penalty in
 * lib/verification.ts.
 *
 * THE NOTES ARE SOURCED; ONLY THEIR TIERS ARE OURS. Each list is Parfumo's
 * verbatim list (read off the page with curl), checked against the key notes
 * on Louis Vuitton's own regional product pages as a web search returned them
 * (louisvuitton.com answers 403 to every automated read, and the playwright
 * skill forbids getting round a bot block). LV's "key notes" are a subset;
 * Parfumo's list must contain all of them. Where LV names a note Parfumo
 * omits, LV wins and it is added (City of Stars' red mandarin and lime came
 * in that way). Note names follow the catalogue's own spelling (Cedar, not
 * Sicilian Cedar) so matching works across houses.
 *
 * THE TIERING RULE, applied mechanically and never tuned to a dupe:
 *   top   - citrus, peppers, light fruits (black currant, lychee, raspberry),
 *           green and aromatic notes (galbanum, grass, lavender)
 *   heart - florals, ginger, warm spices, tea, cacao, incense, ambrette,
 *           marine notes (Cascalone)
 *   base  - woods, oud, patchouli, resins and balsams, ambers, musks
 * A fragrance whose sourced list cannot fill all three tiers under that rule
 * is NOT added, because an empty tier scores zero for every alternative
 * (lib/similarity.ts jaccard). That kept out Symphony (grapefruit, bergamot,
 * orange, ginger: no base) and Pacific Chill (no base note in either list).
 *
 * PRICES are approximate US retail, as every editorial price is, and the page
 * labels them so. Only two were read, on 2026-12-18: Imagination $360 and
 * Ombre Nomade $455 for 100ml on us.louisvuitton.com. The other nine carry
 * $360 on an ASSUMPTION that LV prices its standard 100ml line alike; no
 * search confirmed a price for any of them, and the one other figure found
 * (LV Lovers at $320, Gear Patrol, at its launch) predates that reading. Read
 * each one off LV's own US page when it can be reached, and correct it here.
 * No merchant we earn from stocks Louis Vuitton, so none of these has a buy
 * button or a photograph (L'Immensite's photograph is older, from the My
 * Perfume Shop feed, and stays per the founder's 2026-11-01 rule).
 *
 * FACETS, family, longevity and sillage are editorial estimates, as
 * everywhere else in the catalogue.
 */
const NOTES_LISTED_BY = { notesListedBy: ["Louis Vuitton", "Parfumo"] };

export const LOUIS_VUITTON: ReferenceFragrance[] = [
  {
    // Moved here from other.ts on 2026-12-18. Its old pyramid (bergamot,
    // ambrette, sandalwood, white musk) matched neither LV nor Parfumo, which
    // both list grapefruit, ginger, Cascalone, ambroxan, ambergris and
    // labdanum. Its old $175 was years stale.
    slug: "limmensite",
    name: "L'Immensite",
    brand: "Louis Vuitton",
    family: "Fresh Woody",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Grapefruit"],
      heart: ["Ginger", "Cascalone"],
      base: ["Ambroxan", "Ambergris", "Labdanum"],
    },
    facets: { freshness: 7, sweetness: 2, warmth: 4, woodyDepth: 4, longevity: 7, sillage: 6 },
    longevityHoursRange: [6, 8],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-limmensite",
  },
  {
    slug: "imagination",
    name: "Imagination",
    brand: "Louis Vuitton",
    family: "Citrus Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Bergamot"],
      heart: ["Ginger", "Neroli", "Cinnamon", "Black Tea"],
      base: ["Ambroxan", "Cedar"],
    },
    facets: { freshness: 8, sweetness: 2, warmth: 4, woodyDepth: 4, longevity: 6, sillage: 6 },
    longevityHoursRange: [6, 8],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-imagination",
  },
  {
    slug: "afternoon-swim",
    name: "Afternoon Swim",
    brand: "Louis Vuitton",
    family: "Citrus Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Mandarin", "Orange", "Bergamot"],
      heart: ["Ginger"],
      base: ["Ambergris"],
    },
    facets: { freshness: 9, sweetness: 3, warmth: 2, woodyDepth: 2, longevity: 5, sillage: 6 },
    longevityHoursRange: [5, 7],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-afternoon-swim",
  },
  {
    slug: "ombre-nomade",
    name: "Ombre Nomade",
    brand: "Louis Vuitton",
    family: "Oriental Woody",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Raspberry"],
      heart: ["Incense"],
      base: ["Oud", "Benzoin"],
    },
    facets: { freshness: 1, sweetness: 5, warmth: 8, woodyDepth: 9, longevity: 9, sillage: 9 },
    longevityHoursRange: [9, 12],
    sillageLabel: "Beast Mode",
    priceUsd: 455,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-ombre-nomade",
  },
  {
    slug: "lv-lovers",
    name: "LV Lovers",
    brand: "Louis Vuitton",
    family: "Woody Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Bergamot", "Galbanum"],
      heart: ["Ginger"],
      base: ["Cedar", "Sandalwood"],
    },
    facets: { freshness: 6, sweetness: 2, warmth: 4, woodyDepth: 7, longevity: 6, sillage: 5 },
    longevityHoursRange: [5, 7],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-lv-lovers",
  },
  {
    slug: "orage",
    name: "Orage",
    brand: "Louis Vuitton",
    family: "Woody Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Bergamot"],
      heart: ["Iris", "Ambrette"],
      base: ["Vetiver", "Patchouli"],
    },
    facets: { freshness: 5, sweetness: 2, warmth: 5, woodyDepth: 8, longevity: 7, sillage: 6 },
    longevityHoursRange: [6, 8],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-orage",
  },
  {
    slug: "meteore",
    name: "Meteore",
    brand: "Louis Vuitton",
    family: "Citrus Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Bergamot", "Mandarin", "Orange", "Pink Pepper", "Sichuan Pepper", "Black Pepper", "Lavender"],
      heart: ["Neroli", "Cardamom", "Nutmeg"],
      base: ["Vetiver"],
    },
    facets: { freshness: 8, sweetness: 2, warmth: 4, woodyDepth: 4, longevity: 6, sillage: 6 },
    longevityHoursRange: [5, 7],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-meteore",
  },
  {
    slug: "sur-la-route",
    name: "Sur la Route",
    brand: "Louis Vuitton",
    family: "Citrus Aromatic",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Citron", "Bergamot", "Pink Pepper", "Grass"],
      heart: ["Nutmeg"],
      base: ["Peru Balsam", "White Musk"],
    },
    facets: { freshness: 8, sweetness: 3, warmth: 3, woodyDepth: 3, longevity: 5, sillage: 5 },
    longevityHoursRange: [5, 7],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-sur-la-route",
  },
  {
    slug: "california-dream",
    name: "California Dream",
    brand: "Louis Vuitton",
    family: "Citrus Amber",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Mandarin"],
      heart: ["Ambrette"],
      base: ["Benzoin"],
    },
    facets: { freshness: 7, sweetness: 5, warmth: 5, woodyDepth: 2, longevity: 5, sillage: 5 },
    longevityHoursRange: [5, 7],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-california-dream",
  },
  {
    slug: "attrape-reves",
    name: "Attrape-Reves",
    brand: "Louis Vuitton",
    family: "Floral Fruity",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Lychee", "Bergamot"],
      heart: ["Turkish Rose", "Peony", "Cacao", "Ginger"],
      base: ["Patchouli"],
    },
    facets: { freshness: 3, sweetness: 7, warmth: 6, woodyDepth: 5, longevity: 8, sillage: 7 },
    longevityHoursRange: [7, 9],
    sillageLabel: "Strong",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-attrape-reves",
  },
  {
    slug: "city-of-stars",
    name: "City of Stars",
    brand: "Louis Vuitton",
    family: "Citrus Floral",
    imputedPyramid: NOTES_LISTED_BY,
    notes: {
      top: ["Lemon", "Blood Orange", "Mandarin", "Bergamot", "Lime"],
      heart: ["Tiare"],
      base: ["Sandalwood", "Musk"],
    },
    facets: { freshness: 8, sweetness: 5, warmth: 3, woodyDepth: 3, longevity: 6, sillage: 6 },
    longevityHoursRange: [6, 8],
    sillageLabel: "Moderate",
    priceUsd: 360,
    bottleMl: 100,
    concentration: "Eau de Parfum",
    affiliateLinkId: "original-city-of-stars",
  },
];
