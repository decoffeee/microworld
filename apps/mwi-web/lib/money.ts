/**
 * Money.
 *
 * Every amount in this API is a **decimal string with two places** — `"250000.00"`
 * — and the currency is NPR throughout, with no currency field anywhere. Strings
 * are used deliberately: `core` §3 says never to parse as a native float, because
 * a float round-trip loses precision on exactly the values a bill is made of.
 *
 * So the rule in this file is: **parse for display only.** An amount that is going
 * back to the server travels as the string it arrived as, untouched. The one value
 * this app ever sends back is `expected_total` at checkout, and it must be the
 * literal string the shopper was shown — re-deriving it from a parsed number is
 * how a rounding difference turns into a spurious `ORDERS_CHECKOUT_PRICE_CHANGED`.
 */

/** A decimal amount as the API sends and receives it. Never a `number`. */
export type Decimal = string;

/** Nepal's VAT rate, extracted from a VAT-inclusive total as the 13/113 share. */
const VAT_RATE_NUMERATOR = 13;
const VAT_RATE_DENOMINATOR = 113;

/**
 * Parses a decimal string for display arithmetic.
 *
 * Unlike `utils/pricing.ts`'s `parseAmount`, **zero is a valid result**:
 * `delivery_fee` is `"0.00"` at placement by contract, and treating that as
 * "absent" would hide the line the checkout screen exists to explain.
 */
export function parseDecimal(
  value: Decimal | number | null | undefined,
): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * NPR for display.
 *
 * `en-IN` grouping is deliberate — Nepal uses the South Asian lakh/crore grouping
 * (`4,38,000`), not the Western thousands grouping (`438,000`). The existing
 * storefront already renders prices that way.
 */
export function formatNpr(
  value: Decimal | number | null | undefined,
  options: { withSymbol?: boolean; decimals?: boolean } = {},
): string {
  const { withSymbol = true, decimals = false } = options;
  const amount = parseDecimal(value);
  if (amount === null) return "—";

  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(amount);

  return withSymbol ? `Rs. ${formatted}` : formatted;
}

/** True when `compare_at_price` is a real strike-through and not noise. */
export function hasDiscount(
  price: Decimal | null | undefined,
  compareAtPrice: Decimal | null | undefined,
): boolean {
  const now = parseDecimal(price);
  const before = parseDecimal(compareAtPrice);
  return now !== null && before !== null && before > now;
}

/**
 * Whole-percent saving, or `null` when there is none.
 *
 * Note what this is *not*: a scheduled promotion. `compare_at_price` is a static
 * per-variant strike-through with no start or end date — the `promotions` app is a
 * V2 concept with no code. Anything that implies a countdown or a deadline over
 * this number is inventing data (build plan § Gaps).
 */
export function discountPercent(
  price: Decimal | null | undefined,
  compareAtPrice: Decimal | null | undefined,
): number | null {
  const now = parseDecimal(price);
  const before = parseDecimal(compareAtPrice);
  if (now === null || before === null || before <= now) return null;
  return Math.round(((before - now) / before) * 100);
}

/**
 * The VAT share already contained in a VAT-inclusive subtotal.
 *
 * Only for the rare case where the server has not supplied `vat_amount` — prefer
 * the server's value whenever the response carries one, because this is the
 * *informational* reproduction of a figure the backend owns.
 *
 * Displayed prices are VAT-inclusive; `vat_amount` is the extracted 13/113 share
 * of `subtotal`. It is an invoice line, **not tax accounting**, and it is not
 * added to anything: `grand_total = subtotal + delivery_fee`, with VAT already
 * inside `subtotal`.
 */
export function extractVat(
  subtotal: Decimal | null | undefined,
): number | null {
  const amount = parseDecimal(subtotal);
  if (amount === null) return null;
  return (amount * VAT_RATE_NUMERATOR) / VAT_RATE_DENOMINATOR;
}

/**
 * `grand_total = subtotal + delivery_fee`, for the checkout screen's own
 * arithmetic before an order exists.
 *
 * Once an order exists, read its `grand_total` — the server owns it, recomputes it
 * when staff set the delivery fee, and re-derives `payment_status` from it.
 */
export function grandTotal(
  subtotal: Decimal | null | undefined,
  deliveryFee: Decimal | null | undefined,
): number | null {
  const base = parseDecimal(subtotal);
  if (base === null) return null;
  return base + (parseDecimal(deliveryFee) ?? 0);
}

/**
 * Formats a number back into the two-place decimal string the API expects.
 *
 * Use it **only** for a value this client computed. Never round-trip a value that
 * came from the server through this — send that one back verbatim.
 */
export function toDecimal(amount: number): Decimal {
  return amount.toFixed(2);
}
