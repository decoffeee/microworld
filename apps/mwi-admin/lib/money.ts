/**
 * NPR amounts, which arrive and leave as **decimal strings**.
 *
 * `core-INTEGRATION.md` §3: *"Money. Decimal, serialized as a string to avoid
 * float precision loss. Never parse as a native float."*
 *
 * This file exists so that rule has one place to be obeyed.
 *
 * ## Where a money string *is* parsed as a float, and why each is safe
 *
 * Three places, and no others. Stating them exactly rather than claiming there
 * is one: an absolute claim that is not quite true is worse than a list,
 * because the next person reads the claim and trusts it.
 *
 * 1. **`toNumber`**, below — for display only. The result is formatted and
 *    thrown away; nothing is stored or compared.
 * 2. **`toPaisa`**, below — one parse, immediately rounded to an integer
 *    number of paisa. Exact for any amount under about Rs 90 trillion, which
 *    is the `Number.MAX_SAFE_INTEGER / 100` bound and some four orders of
 *    magnitude above Nepal's GDP. Above it, arithmetic would silently lose
 *    paisa; a retail till is not that, and arbitrary-precision arithmetic here
 *    would be cost with no payer.
 * 3. **Seeding a numeric input** — `orders/components/delivery-fee-panel`
 *    does `Number(order.delivery_fee)`, because a Mantine `NumberInput` holds
 *    a number and cannot hold a decimal string. It round-trips back through
 *    `toMoneyString`, so the wire never sees the float.
 *
 * **What is still forbidden everywhere:** parsing a money string to compute a
 * value that is then stored, sent, summed or compared. That is what
 * `sumMoney`, `multiplyMoney` and `compareMoney` are for.
 *
 * ## The rule, stated as narrowly as it actually is
 *
 * **Parse a money string only to display it. Never to compute a value that is
 * sent back.** `215000.00` survives a round trip through a double intact; a long
 * enough chain of arithmetic on values like it does not, and the failure is a
 * rupee or two that nobody can trace. Every total the admin shows is already
 * computed server-side (`subtotal`, `vat_amount`, `grand_total`, `amount_paid`),
 * so there is no arithmetic for this app to do — which is why there is no
 * `add()` here. If one is ever needed it is integer paisa, not a float.
 *
 * ## There is no currency field
 *
 * `orders` §3: *"NPR throughout (no currency field)."* So the symbol is not
 * derived from data, and a multi-currency store would be a contract change, not
 * a formatting change.
 */

/** What every amount in this backend is denominated in. */
const CURRENCY = "NPR";

/**
 * `ne-NP` rather than `en-NP`.
 *
 * Nepali number grouping is not the Western three-digit one — 215000 groups as
 * `2,15,000` (lakh), not `215,000`. `Intl` knows that for `ne-NP`, and an
 * operator reading a price off a shelf label reads it that way. The **digits**
 * stay Western: `numberingSystem: "latn"` is explicit because the locale's own
 * default would otherwise be Devanagari numerals, and the rest of the app's
 * figures are Western (`config/theme/bit.css` — the dot-matrix face has no
 * Devanagari digits at all).
 */
const LOCALE = "ne-NP-u-nu-latn";

const formatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const plainFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * An amount, for reading. `"215000.00"` → `"NPR 2,15,000.00"`.
 *
 * `null` and an unparseable string both render as an em dash rather than as
 * `NPR NaN`. A missing price is a real state on this backend —
 * `ProductCard.price` is null when a product has no active variant — and an
 * amount that cannot be read is worse than one that admits it is absent.
 */
export function formatMoney(amount: string | null | undefined): string {
  const value = toNumber(amount);
  if (value === null) return "—";
  return formatter.format(value);
}

/**
 * The same, without the currency prefix — for a column of amounts where the
 * heading already says NPR, and repeating it on every row is noise.
 */
export function formatAmount(amount: string | null | undefined): string {
  const value = toNumber(amount);
  if (value === null) return "—";
  return plainFormatter.format(value);
}

/**
 * A **signed** amount, for the one place the sign is the point: a payment fact.
 *
 * `orders` §4: *"Append-only facts; a **negative** `amount` is a refund."* So the
 * minus sign is not a formatting detail, it is the difference between money
 * taken and money given back, and a refund row that reads like a payment is a
 * bookkeeping error waiting to happen. An explicit `+` on the positive case is
 * what makes the pair legible as a ledger rather than as a list.
 */
export function formatSignedAmount(amount: string | null | undefined): string {
  const value = toNumber(amount);
  if (value === null) return "—";
  const rendered = plainFormatter.format(Math.abs(value));
  if (value === 0) return rendered;
  return `${value < 0 ? "−" : "+"}${rendered}`;
}

/** True when a payment fact is a refund. */
export function isRefund(amount: string | null | undefined): boolean {
  const value = toNumber(amount);
  return value !== null && value < 0;
}

/**
 * What goes on the wire.
 *
 * `inventory` §9: *"Money input is accepted as a decimal string or JSON number;
 * responses always serialize strings. **Send strings** to avoid client float
 * damage."* So a form's numeric input is stringified here, at the boundary,
 * rather than each `.api.ts` remembering to.
 *
 * Two places to be exact to two decimals, both from the contract: `orders`
 * amounts are *"decimal strings with 2 places"*, and version 1.0.1's Change
 * History records `amount_paid` being corrected to two places — so the backend
 * cares.
 */
export function toMoneyString(value: number | string): string {
  // `Number()` here rather than `toNumber`, because this one must not swallow
  // an unparseable value into `null` — it hands the original string back
  // instead, so a value the client cannot read is still sent for the server to
  // judge rather than silently becoming "0.00".
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed.toFixed(2) : value;
  }
  return value.toFixed(2);
}

/**
 * Money arithmetic, done in paisa.
 *
 * ## Why this exists at all
 *
 * Every amount on the wire is server-computed, so the app almost never needs to
 * *do* arithmetic — it formats. The exception is a draft: while an order is
 * being keyed in, there is no server total yet, and a screen that lists lines
 * without adding them up makes the operator add them by hand.
 *
 * ## Why paisa and not `Number`
 *
 * `1999.99 * 3` is `5999.969999999999` in binary floating point. Two decimals
 * hide that at the moment it is rendered and stop hiding it the moment a total
 * is compared to the server's, or a third line is added, or the value is
 * stringified for a payload. Integers of paisa have none of that: the rounding
 * happens once, at the parse, where the input is known to be a two-place
 * decimal string.
 *
 * These return **strings**, like everything else about money here, so a caller
 * cannot accidentally keep doing sums in floats downstream.
 */
function toPaisa(amount: string | null | undefined): number {
  const value = toNumber(amount);
  return value === null ? 0 : Math.round(value * 100);
}

function fromPaisa(paisa: number): string {
  const sign = paisa < 0 ? "-" : "";
  const absolute = Math.abs(paisa);
  return `${sign}${Math.trunc(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`;
}

/** One line's total. A quantity is a count, so it is exact as an integer. */
export function multiplyMoney(
  amount: string | null | undefined,
  quantity: number,
): string {
  return fromPaisa(toPaisa(amount) * Math.round(quantity));
}

/** Adds amounts exactly. An unparseable or missing amount contributes nothing. */
export function sumMoney(amounts: Array<string | null | undefined>): string {
  return fromPaisa(
    amounts.reduce<number>((total, amount) => total + toPaisa(amount), 0),
  );
}

/**
 * Orders two amounts. Negative, zero, positive — `Array.sort`'s convention.
 *
 * Comparing money as floats is the same hazard as adding it: `0.1 + 0.2 < 0.3`
 * is true. `payment_status` turns on exactly this comparison (`orders` §5:
 * paid when the net reaches the total, partial below it), so a paisa-exact
 * compare is the difference between "paid" and "partial" on an order that is
 * settled to the paisa.
 */
export function compareMoney(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  return toPaisa(a) - toPaisa(b);
}

/**
 * The display parse. See the file docblock for the full list of the three
 * places money is parsed as a float, and why each is safe.
 *
 * Returns `null` for null, undefined, an empty string, and anything
 * unparseable — so every caller above renders an em dash rather than `NaN`, and
 * none of them has to test for the four cases separately.
 */
function toNumber(amount: string | null | undefined): number | null {
  if (amount === null || amount === undefined || amount === "") return null;
  const value = Number(amount);
  return Number.isFinite(value) ? value : null;
}
