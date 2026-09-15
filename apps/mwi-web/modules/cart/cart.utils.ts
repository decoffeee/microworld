/**
 * Cart derivations.
 *
 * All of this exists to answer one question the server's `total` cannot: **what
 * will the shopper actually be charged?** `total` is the sum over every line
 * including unavailable ones, so on a cart with a blocked line it is not the
 * checkout figure. Showing it alone is how a store ends up with a support ticket
 * per order.
 */

import { parseDecimal, toDecimal } from "@/lib/money";

import {
  CART_MAX_QUANTITY,
  CART_MIN_QUANTITY,
  type Cart,
  type CartItem,
  type CartSummary,
} from "./cart.types";

const EMPTY_CART: Cart = { items: [], total: "0.00" };

/**
 * Splits the cart into what can be ordered and what cannot, and totals each.
 *
 * `total` is passed through **verbatim** rather than recomputed: it is the server's
 * figure, and re-deriving it from parsed line totals would risk a rounding
 * difference against the very number `expected_total` is compared to at checkout.
 * `orderableTotal` is computed here because no endpoint provides it.
 */
export function summariseCart(cart: Cart | undefined): CartSummary {
  const source = cart ?? EMPTY_CART;
  const items = source.items ?? [];

  const blockedItems = items.filter((item) => !item.is_available);
  const orderable = items.filter((item) => item.is_available);

  const orderableTotal = orderable.reduce(
    (sum, item) => sum + (parseDecimal(item.line_total) ?? 0),
    0,
  );

  return {
    items,
    lineCount: items.length,
    unitCount: items.reduce((sum, item) => sum + item.quantity, 0),
    total: source.total ?? "0.00",
    orderableTotal: toDecimal(orderableTotal),
    blockedItems,
    // Checkout refuses on either count: an unorderable line blocks the whole
    // placement, and an empty cart has nothing to place.
    isBlocked: blockedItems.length > 0 || items.length === 0,
    isEmpty: items.length === 0,
  };
}

/** Clamps a stepper value into the server's accepted range. */
export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return CART_MIN_QUANTITY;
  return Math.min(
    CART_MAX_QUANTITY,
    Math.max(CART_MIN_QUANTITY, Math.round(quantity)),
  );
}

/**
 * Why a line is blocked, in words the shopper can act on.
 *
 * The API gives one boolean for three distinct causes — the variant went inactive,
 * its product left `published`, or stock no longer covers the quantity — and does
 * not say which. So the copy cannot name the cause without guessing. It names the
 * remedy instead, which is the same in all three cases and is what the shopper
 * actually needs.
 */
export function blockedReason(item: CartItem): string {
  return `${item.product_name} is not available to order right now. Remove it, or reduce the quantity, to place the rest of your order.`;
}

/**
 * Finds an existing line for a variant.
 *
 * Add-to-cart **sets** rather than increments, so a product page has to know the
 * current quantity before sending one — otherwise "add" silently resets a line the
 * shopper had at 3 back to 1.
 */
export function lineForVariant(
  cart: Cart | undefined,
  variantId: string,
): CartItem | undefined {
  return cart?.items?.find((item) => item.variant === variantId);
}

/**
 * The quantity to send when adding `count` more of a variant.
 *
 * Encapsulates the set-not-increment rule so no caller has to remember it, and
 * clamps, because the server rejects anything outside 1-20 rather than clamping it
 * for us.
 */
export function quantityToSend(
  cart: Cart | undefined,
  variantId: string,
  addCount = 1,
): number {
  const existing = lineForVariant(cart, variantId);
  return clampQuantity((existing?.quantity ?? 0) + addCount);
}
