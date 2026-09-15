"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useIsSignedIn } from "@/modules/account/auth";

import * as cartApi from "./cart.api";
import { summariseCart } from "./cart.utils";
import type { AddToCartInput, Cart, UpdateCartItemInput } from "./cart.types";

/** Array-form keys so `["cart"]` invalidates the cart and the nav badge together. */
export const cartKeys = {
  all: ["cart"] as const,
  cart: () => [...cartKeys.all, "current"] as const,
};

/**
 * The cart, summarised.
 *
 * `enabled` on sign-in state, because there is **no guest cart** — calling this
 * anonymously is a guaranteed 401 that would trip the refresh interceptor for
 * nothing. The nav badge and the cart page both read this, so they always agree.
 *
 * `staleTime: 0`: prices and availability are live and lock only at placement, so a
 * cached cart is a cart showing a price the shopper will not be charged.
 */
export function useCart() {
  const isSignedIn = useIsSignedIn();

  const query = useQuery({
    queryKey: cartKeys.cart(),
    queryFn: cartApi.fetchCart,
    enabled: isSignedIn,
    staleTime: 0,
  });

  return { ...query, summary: summariseCart(query.data) };
}

/**
 * Every cart mutation invalidates the whole cart rather than patching the cache.
 *
 * Deliberate: a line's `unit_price` and `is_available` are live, and changing one
 * line can change what the shopper owes on another (stock that no longer covers a
 * quantity). A surgical cache update would show a stale total, which on this screen
 * is the one thing that must not happen.
 */
function useCartMutation<TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<TOutput>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
  });
}

/**
 * Add to cart.
 *
 * Callers must send the intended **final** quantity, not `1` — adding an
 * already-carted variant *sets* the line rather than incrementing it. Use
 * `quantityToSend(cart, variantId, n)` to get that right.
 */
export function useAddToCart() {
  return useCartMutation<AddToCartInput, unknown>(cartApi.addToCart);
}

export function useUpdateCartItem() {
  return useCartMutation<UpdateCartItemInput, unknown>(cartApi.updateCartItem);
}

export function useRemoveCartItem() {
  return useCartMutation<string, void>(cartApi.removeCartItem);
}

/** Distinct lines, for the nav badge. Undefined while unknown, 0 when empty. */
export function useCartCount(): number | undefined {
  const isSignedIn = useIsSignedIn();
  const { data, isPending } = useQuery({
    queryKey: cartKeys.cart(),
    queryFn: cartApi.fetchCart,
    enabled: isSignedIn,
    staleTime: 0,
  });

  if (!isSignedIn) return undefined;
  if (isPending) return undefined;
  return (data as Cart | undefined)?.items?.length ?? 0;
}
