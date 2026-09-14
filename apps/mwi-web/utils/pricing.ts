import { SALE } from "@/config/theme/tokens";

/**
 * Reads an amount that may already be formatted for display.
 *
 * The product API hands prices over as localised strings ("4,38,000") while
 * card data uses plain numbers, so both shapes have to parse the same way.
 * Returns null for anything that is not a usable amount.
 */
export function parseAmount(value: string | number | undefined | null) {
  if (value === undefined || value === null) return null;

  const amount =
    typeof value === "number" ? value : Number(value.replace(/[^\d.]/g, ""));

  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

/**
 * Whole-percent saving of `price` against `mrp`, rounded to the nearest
 * percent. Returns null when there is no saving worth showing — no MRP, a
 * price that is not actually lower, or a discount under `minPercentToShow`.
 */
export function discountPercent(
  price: string | number | undefined | null,
  mrp: string | number | undefined | null,
) {
  const now = parseAmount(price);
  const before = parseAmount(mrp);

  if (now === null || before === null || before <= now) return null;

  const percent = Math.round(((before - now) / before) * 100);

  return percent >= SALE.minPercentToShow ? percent : null;
}
