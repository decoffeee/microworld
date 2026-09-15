/** Cart fixtures. Deleted in Phase 8 with the `FIXTURES_ENABLED` branches. */

import { ERROR } from "@/lib/errors";
import { fixtureDelay, fixtureError } from "@/lib/mode";
import { toDecimal, parseDecimal } from "@/lib/money";

import {
  CART_MAX_QUANTITY,
  CART_MIN_QUANTITY,
  type AddToCartInput,
  type Cart,
  type CartItem,
  type UpdateCartItemInput,
} from "./cart.types";

/**
 * Module-level so mutations persist across calls within a session — a cart whose
 * quantity stepper reset on every render would not exercise anything.
 *
 * One line is deliberately `is_available: false`: it is the state the whole cart
 * screen is designed around, and a fixture without it would let the blocked-line
 * treatment ship untested.
 */
const items: CartItem[] = [
  {
    id: "line-1",
    variant: "var-16-512",
    product_name: "MacBook Air M3",
    product_slug: "macbook-air-m3",
    sku: "MBA-M3-16-512",
    variant_suffix: "16GB / 512GB",
    unit_price: "215000.00",
    quantity: 1,
    line_total: "215000.00",
    is_available: true,
  },
  {
    id: "line-2",
    variant: "var-k2",
    product_name: "Keychron K2 Pro",
    product_slug: "keychron-k2-pro",
    sku: "KC-K2-PRO",
    variant_suffix: "",
    unit_price: "18500.00",
    quantity: 2,
    line_total: "37000.00",
    is_available: false,
  },
];

function recalc(item: CartItem): CartItem {
  const unit = parseDecimal(item.unit_price) ?? 0;
  return { ...item, line_total: toDecimal(unit * item.quantity) };
}

/** Includes unavailable lines, exactly as the contract's `total` does. */
function total(): string {
  return toDecimal(
    items.reduce((sum, item) => sum + (parseDecimal(item.line_total) ?? 0), 0),
  );
}

export async function fetchCart(): Promise<Cart> {
  return fixtureDelay<Cart>({ items: items.map(recalc), total: total() });
}

export async function addToCart(input: AddToCartInput): Promise<CartItem> {
  if (
    input.quantity < CART_MIN_QUANTITY ||
    input.quantity > CART_MAX_QUANTITY
  ) {
    fixtureError(
      ERROR.ORDERS_CART_QUANTITY_INVALID,
      `Quantity must be between ${CART_MIN_QUANTITY} and ${CART_MAX_QUANTITY}.`,
      { details: { quantity: ["Outside the accepted range."] } },
    );
  }

  const existing = items.find((item) => item.variant === input.variant);
  if (existing) {
    // SETS the quantity rather than incrementing, and still returns 201.
    existing.quantity = input.quantity;
    return fixtureDelay(recalc(existing));
  }

  const created: CartItem = recalc({
    id: `line-${items.length + 1}`,
    variant: input.variant,
    product_name: "MacBook Air M3",
    product_slug: "macbook-air-m3",
    sku: "MBA-M3-16-512",
    variant_suffix: "16GB / 512GB",
    unit_price: "215000.00",
    quantity: input.quantity,
    line_total: "0.00",
    is_available: true,
  });
  items.push(created);
  return fixtureDelay(created);
}

export async function updateCartItem({
  id,
  quantity,
}: UpdateCartItemInput): Promise<CartItem> {
  const line = items.find((item) => item.id === id);
  // Ownership scoping surfaces as NOT_FOUND, never 403.
  if (!line) fixtureError(ERROR.NOT_FOUND, "Not found.", { status: 404 });

  if (quantity < CART_MIN_QUANTITY || quantity > CART_MAX_QUANTITY) {
    fixtureError(ERROR.ORDERS_CART_QUANTITY_INVALID, "Invalid quantity.", {
      details: { quantity: ["Outside the accepted range."] },
    });
  }

  line.quantity = quantity;
  return fixtureDelay(recalc(line));
}

export async function removeCartItem(id: string): Promise<void> {
  const index = items.findIndex((item) => item.id === id);
  if (index === -1)
    fixtureError(ERROR.NOT_FOUND, "Not found.", { status: 404 });
  items.splice(index, 1);
  await fixtureDelay(null, 140);
}

/** Checkout empties the cart in one transaction. */
export function clearFixtureCart(): void {
  items.splice(0, items.length);
}

export function fixtureCartTotal(): string {
  return total();
}

export function fixtureCartItems(): CartItem[] {
  return items.map(recalc);
}
