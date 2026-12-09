/**
 * When each retailer's prices on this site were last read.
 *
 * WHY THIS EXISTS (2026-12-10). Every price here is a snapshot taken when a
 * feed was ingested or a product page was read, and nothing refreshes it. By
 * December the newest was two months old and buy buttons still said "Buy for
 * $77.95" while the shop at the far end charged whatever it charges today. A
 * price on a button is read as a promise about the page it opens, so the
 * founder's call was: no price inside a buy button, and every price that IS
 * shown says when it was read. This file is the one place those dates live.
 *
 * Keyed by the merchant's display name exactly as offers carry it
 * (`MerchantOffer.merchant`, `CJ_MERCHANT.name`, `PM_MERCHANT.name`,
 * `IRFE_MERCHANT.name`). An unknown name returns null and the caller must then
 * say nothing about a date rather than guess one.
 *
 * Sources for each date, so the next person can check rather than trust:
 * - FragranceShop.com: `lib/data/cj-offers.generated.ts` header, Generated
 *   2026-09-20. The feed itself may be a little older; that run is the last
 *   time anything read it.
 * - Perfumania.com: `lib/data/pm-offers.generated.ts` header, 2026-09-09.
 * - IRFE: `lib/data/irfe-offers.ts`, transcribed from the CJ feed of 2026-10-04.
 * - Opulensi, Clone of Perfume, AromaPassions: read off each merchant's live
 *   product pages between 2026-09-02 and 2026-09-05 (git history of
 *   `lib/dupes-data.ts`, commits fe15c48 to e106c89).
 * - My Perfume Shop: its Awin feed of 2026-09-01. Programme closed; these rows
 *   carry no buy button, but they still show a price.
 *
 * WHEN YOU REFRESH A SOURCE, CHANGE ITS DATE HERE IN THE SAME COMMIT, or the
 * page will tell readers a fresh price is stale, or worse, the reverse.
 */
const PRICE_READ_ON: Record<string, string> = {
  "FragranceShop.com": "2026-09-20",
  "Perfumania.com": "2026-09-09",
  IRFE: "2026-10-04",
  "Opulensi Perfumes": "2026-09-03",
  "Clone of Perfume": "2026-09-03",
  AromaPassions: "2026-09-05",
  "My Perfume Shop": "2026-09-01",
};

const MONTH_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "September 2026", or null when we do not know when the price was read. */
export function priceReadMonth(merchant: string): string | null {
  const iso = PRICE_READ_ON[merchant];
  return iso ? MONTH_FORMAT.format(new Date(`${iso}T00:00:00Z`)) : null;
}

/**
 * One month label covering several merchants, for a caption that sits under a
 * group of prices. Returns null if any of them is unknown, because "prices as
 * listed in September 2026" must not quietly cover a price whose date we do
 * not have. Different months are each written in full ("September 2026 and
 * October 2026").
 */
export function priceReadMonths(merchants: string[]): string | null {
  const months: string[] = [];
  for (const m of merchants) {
    const label = priceReadMonth(m);
    if (!label) return null;
    if (!months.includes(label)) months.push(label);
  }
  if (months.length === 0) return null;
  return months.length === 1 ? months[0] : `${months.slice(0, -1).join(", ")} and ${months[months.length - 1]}`;
}
