/**
 * Cart endpoints — `orders/INTEGRATION.md` §7.
 *
 * All four require a customer token. `GET /orders/cart/` returns **one object**
 * wrapping its items — it is not paginated and not a bare array, unlike almost
 * every other list-shaped thing in this API.
 */

import { get, patch, post, remove } from "@/lib/api";
import { FIXTURES_ENABLED } from "@/lib/mode";

import * as fixtures from "./cart.fixtures";
import type {
  AddToCartInput,
  Cart,
  CartItem,
  UpdateCartItemInput,
} from "./cart.types";

/**
 * `GET /orders/cart/` — live prices and availability.
 *
 * Worth re-fetching immediately before checkout: `is_available` and `unit_price`
 * are live and may have moved since the lines were added, and the contract says so
 * explicitly. A stale cart is what produces a surprise 409 at placement.
 */
export async function fetchCart(): Promise<Cart> {
  if (FIXTURES_ENABLED) return fixtures.fetchCart();
  return get<Cart>("/orders/cart/");
}

/**
 * `POST /orders/cart/items/` — add, or **set** the quantity of an already-carted
 * variant. Returns 201 either way.
 *
 * The set-not-increment semantics are the sharp edge: a product page that always
 * sends `quantity: 1` will silently reset a line the shopper had at 3.
 *
 * The first add creates the cart row lazily; there is no "create cart" call.
 */
export async function addToCart(input: AddToCartInput): Promise<CartItem> {
  if (FIXTURES_ENABLED) return fixtures.addToCart(input);
  return post<CartItem>("/orders/cart/items/", input);
}

/** `PATCH /orders/cart/items/<id>/` — set a line's quantity (1-20). */
export async function updateCartItem({
  id,
  quantity,
}: UpdateCartItemInput): Promise<CartItem> {
  if (FIXTURES_ENABLED) return fixtures.updateCartItem({ id, quantity });
  return patch<CartItem>(`/orders/cart/items/${encodeURIComponent(id)}/`, {
    quantity,
  });
}

/**
 * `DELETE /orders/cart/items/<id>/` — returns **200 with a message**, never 204.
 *
 * A 404 here means the line is not the caller's *or* does not exist — ownership
 * scoping returns `NOT_FOUND`, never 403, so a 404 is not proof of non-existence.
 * Either way the right response is to re-fetch the cart.
 */
export async function removeCartItem(id: string): Promise<void> {
  if (FIXTURES_ENABLED) return fixtures.removeCartItem(id);
  await remove<unknown>(`/orders/cart/items/${encodeURIComponent(id)}/`);
}
