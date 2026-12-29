import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ValueBar } from "@/components/dupe-finder/value-bar";
import { describeValueMultiple, formatPricePerMl, pricePerMl, valueMultiple } from "@/lib/similarity";
import { getOriginalPricing } from "@/lib/catalog";
import { priceReadMonths } from "@/lib/price-dates";
import type { DupeCandidate, ReferenceFragrance } from "@/lib/types";

/**
 * Grouped spec comparison - three clusters (Composition, Wear, Value), each
 * with one heading and one soft divider, never a hairline under every row.
 * See DESIGN.md §8 - this is the direct answer to Fragrantica's plain note-
 * pyramid text list.
 *
 * The buy button that used to close the Value section moved to
 * components/dupe-finder/buy-actions.tsx during the marketplace pivot: buying
 * is now a three-way branch (dupe, original, or our own bottle) that this
 * panel has no business owning, and a house product has no affiliate link for
 * it to point at.
 */
export function SpecPanel({
  reference,
  dupe,
}: {
  reference: ReferenceFragrance;
  dupe: DupeCandidate;
}) {
  // Compare against what the shop actually charges, falling back to our own
  // approximate figure only where no retailer price exists for a known size.
  const original = getOriginalPricing(reference);
  const multiple = valueMultiple(reference, dupe, original);
  // The "Nx cheaper" claim is only as current as the two prices under it, so
  // it says when they were read (lib/price-dates.ts). Only computed when the
  // original's price is a retailer's: an editorial price has no read date and
  // gets its own sentence below instead.
  const pricesReadIn =
    original.source === "retailer" && original.merchantName
      ? priceReadMonths([original.merchantName, ...(dupe.offers ?? []).map((o) => o.merchant)])
      : null;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Composition
        </h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <NoteColumn label={reference.name} accent="reference" notes={reference.notes} />
          <NoteColumn label={dupe.name} accent="dupe" notes={dupe.notes} />
        </div>
        {/* Same disclosure as the /fragrance page, shorter: the columns above
            show OUR tiering for a house that publishes none, side by side with
            a seller's, and must not read as the house's own pyramid. */}
        {reference.imputedPyramid && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {reference.brand} publishes no note pyramid for {reference.name}; the notes are as{" "}
            {reference.imputedPyramid.notesListedBy.join(" and ")} list them, and their split into
            top, heart and base is our own assessment, not {`${reference.brand}'s`}.
          </p>
        )}
      </section>

      <div className="h-px bg-border" />

      <section className="flex flex-col gap-3">
        <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Wear
        </h4>
        <div className="grid gap-4 sm:grid-cols-2">
          <WearColumn
            accent="reference"
            concentration={reference.concentration}
            longevity={reference.longevityHoursRange}
            sillage={reference.sillageLabel}
          />
          <WearColumn
            accent="dupe"
            concentration={dupe.concentration}
            longevity={dupe.longevityHoursRange}
            sillage={dupe.sillageLabel}
          />
        </div>
      </section>

      <div className="h-px bg-border" />

      <section className="flex flex-col gap-4">
        <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Value
        </h4>
        {/* The bar runs off getOriginalPricing() like everything else here.
            It used to read reference.priceUsd/bottleMl directly, which is the
            hand-maintained approximate-retail figure - so on any reference a
            retailer discounts hard (FragranceShop sells Obsession at $21.95
            against our $76) the bar quoted one price-per-ml and the sentence
            two lines below it quoted another, for the same bottle. Same
            resolver, one number. */}
        <ValueBar
          label="Price per ml"
          referenceValue={pricePerMl(original.priceUsd, original.bottleMl)}
          dupeValue={pricePerMl(dupe.priceUsd, dupe.bottleMl)}
          formatValue={(n) => `$${n.toFixed(2)}`}
        />
        <p className="text-sm text-muted-foreground">
          Per millilitre, {dupe.name} is{" "}
          <strong className="font-semibold text-foreground">{describeValueMultiple(multiple)}</strong>{" "}
          than {reference.name} (
          {formatPricePerMl(original.priceUsd, original.bottleMl)} vs{" "}
          {formatPricePerMl(dupe.priceUsd, dupe.bottleMl)}, {dupe.bottleMl}ml bottle).{" "}
          {/* The "$" was missing here until 2026-12-10: inside a template
              literal `${original.priceUsd}` is only the interpolation, so the
              sentence read "77.95 is FragranceShop.com's price". */}
          {original.source === "retailer"
            ? `$${original.priceUsd} is ${original.merchantName}'s price for the ${original.bottleMl}ml bottle${
                pricesReadIn ? `, and both prices are as listed in ${pricesReadIn}` : ""
              }. Prices change, so check the shop for today's.`
            : "The original's price is our own approximate retail figure, and retail prices change."}
        </p>
      </section>
    </div>
  );
}

function NoteColumn({
  label,
  accent,
  notes,
}: {
  label: string;
  accent: "reference" | "dupe";
  notes: { top: string[]; heart: string[]; base: string[] };
}) {
  return (
    <div className="flex flex-col gap-2 rounded-frame border border-border p-4">
      <Badge variant={accent}>{label}</Badge>
      <NoteRow label="Top" values={notes.top} />
      <NoteRow label="Heart" values={notes.heart} />
      <NoteRow label="Base" values={notes.base} />
    </div>
  );
}

function NoteRow({ label, values }: { label: string; values: string[] }) {
  return (
    <p className="text-sm">
      <span className="font-semibold text-foreground/70">{label}: </span>
      <span className="text-foreground/85">{values.join(", ")}</span>
    </p>
  );
}

function WearColumn({
  accent,
  concentration,
  longevity,
  sillage,
}: {
  accent: "reference" | "dupe";
  concentration: string;
  longevity: [number, number];
  sillage: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-frame border border-border p-4 text-sm">
      {/* Swatch plus plain text, not tinted text. `text-reference` measures
          2.77:1 on this card in dark mode and `text-dupe` 4.03:1, both under
          AA at this size - they are badge grounds, not foreground colours. The
          swatch carries the same series identity as a non-text mark, where the
          bar is 3:1, and a shape beside the word also means the two columns are
          no longer told apart by hue alone. */}
      <span className="flex items-center gap-2 font-semibold">
        <span
          aria-hidden
          className={cn(
            "h-2 w-2 shrink-0 rounded-pill",
            accent === "reference" ? "bg-reference-mark" : "bg-dupe-mark"
          )}
        />
        {concentration}
      </span>
      <p>
        <span className="font-semibold text-foreground/70">Longevity: </span>
        {longevity[0]}-{longevity[1]} hours
      </p>
      <p>
        <span className="font-semibold text-foreground/70">Sillage: </span>
        {sillage}
      </p>
    </div>
  );
}
