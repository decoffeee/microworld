/**
 * Types the whole app shares, and the one error shape every domain narrows.
 *
 * Domain models do **not** live here — each module owns its own `.types.ts`,
 * typed from that app's `INTEGRATION.md` §4. This file is only for shapes the
 * *envelope* imposes, which is to say shapes that belong to no domain.
 */

/**
 * `error.details` from the API's error envelope.
 *
 * **Never `Record<string, string[]>`.** `core-INTEGRATION.md` §3 is explicit
 * about this, and it is the kind of type that looks harmless and then throws at
 * runtime:
 *
 * > The field-name-to-messages shape is the common case, not a guarantee. An app
 * > may put a richer value under a key when a list of strings could not carry
 * > what the client needs to act. Type it as an open map of `unknown` and narrow
 * > per error code.
 *
 * Two real examples of the richer form already in the contract:
 * `ORDERS_CHECKOUT_PRICE_CHANGED` sends `details.current_total`, and
 * `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` sends `details.sku` — neither is a list
 * of validation messages; both are data the screen has to act on.
 *
 * `details` is **always present** and is `{}` when there is nothing to say, so
 * the field is never optional — only its contents are unknown.
 */
export type ApiErrorDetails = Record<string, unknown>;

/**
 * The narrowing helper the per-code handlers use.
 *
 * `details.new_password` from `AUTH_PASSWORD_WEAK` is the common case — a list
 * of Django validator messages whose text the contract deliberately does not
 * enumerate, so it is rendered verbatim.
 *
 * Returns `undefined` rather than `[]` for an absent or wrong-shaped key, so a
 * caller can tell "the server said nothing about this field" from "the server
 * said nothing was wrong with it".
 */
export function fieldMessages(
  details: ApiErrorDetails | undefined,
  field: string,
): string[] | undefined {
  const value = details?.[field];
  if (!Array.isArray(value)) return undefined;
  const messages = value.filter(
    (item): item is string => typeof item === "string",
  );
  return messages.length > 0 ? messages : undefined;
}

/**
 * A single scalar out of `details`, for the codes that send one.
 *
 * `ORDERS_CHECKOUT_PRICE_CHANGED` sends `details.current_total` as a one-element
 * array of a decimal string — a list shape carrying a single value — which is
 * exactly the case the "not `string[]`" rule exists for.
 */
export function fieldValue(
  details: ApiErrorDetails | undefined,
  field: string,
): string | undefined {
  const value = details?.[field];
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

/**
 * The Bikram Sambat twin the backend attaches beside several Gregorian dates.
 *
 * Its home is here rather than in a module because three domains carry it —
 * `orders` (`placed_at_bs`, `delivered_at_bs`, and each timeline entry's
 * `created_at_bs`) and `audit` (`created_at_bs`) — and a shape duplicated per
 * module is a shape that drifts.
 *
 * **A twin is `null` whenever its Gregorian source is null**, except on a stored
 * audit event, where it is never null. Rendering lives in `lib/bs.ts`.
 */
export interface BsDate {
  year: number;
  month: number;
  /** English month name — "Bhadra", not Devanagari. */
  month_name: string;
  day: number;
  /** Pre-rendered by the server, e.g. "2083 Bhadra 2". Use it as-is. */
  display: string;
}
