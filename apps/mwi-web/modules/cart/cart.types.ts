/**
 * The cart — `orders/INTEGRATION.md` §4.
 *
 * **Nothing is locked in a cart.** Prices and availability are live and lock only
 * at placement; a cart line holds no stock and reserves no price. The cart screen
 * has to say so, because a shopper who adds an item at 215,000 and checks out at
 * 229,000 will otherwise read the difference as a bait-and-switch rather than as
 * the store's price changing.
 *
 * **There is no guest cart.** The whole surface requires a signed-in customer and
 * there is nothing to merge at login (`orders` §9), which is why add-to-cart from a
 * signed-out state routes through `useRequireAuth` with a replayable intent.
 */

import type { Decimal } from "@/lib/money";

export interface CartItem {
  id: string;
  /** The inventory variant UUID — what add-to-cart sends, not the product id. */
  variant: string;
  product_name: string;
  /** For linking back to the product page. */
  product_slug: string;
  sku: string;
  /** e.g. `"16GB / 512GB"`. Empty for a single-variant product. */
  variant_suffix: string;
  /** **Live**, not the price when the line was added. */
  unit_price: Decimal;
  quantity: number;
  line_total: Decimal;
  /**
   * False when the variant went inactive, its product left `published`, **or stock
   * no longer covers the quantity**.
   *
   * It does **not** block here — checkout is where an unorderable line refuses the
   * whole placement. So the cart flags the line clearly and keeps it; silently
   * removing it would leave the shopper wondering what happened to their item.
   */
  is_available: boolean;
}

export interface Cart {
  items: CartItem[];
  /**
   * The live sum over **all** lines, **including unavailable ones**.
   *
   * This is the trap in the whole cart screen: showing this number alone next to a
   * flagged line means the total the shopper sees is not the total they will pay.
   * Render both — the full figure and the orderable subtotal — or the number is a
   * lie by omission.
   */
  total: Decimal;
}

/** Quantity bounds. The stepper clamps to these; the server rejects outside them. */
export const CART_MIN_QUANTITY = 1;
export const CART_MAX_QUANTITY = 20;

export interface AddToCartInput {
  variant: string;
  /**
   * 1-20.
   *
   * Note the semantics: adding an **already-carted** variant **sets** the quantity
   * to this value rather than incrementing it — and still returns 201. So an
   * "Add to cart" button on a product page whose item is already in the cart must
   * send the intended final quantity, not 1, or it will silently reset the line.
   */
  quantity: number;
}

export interface UpdateCartItemInput {
  id: string;
  quantity: number;
}

/* -------------------------------------------------------------------------- */
/* Derived                                                                    */
/* -------------------------------------------------------------------------- */

/** What the cart screen and the nav badge actually need. */
export interface CartSummary {
  items: CartItem[];
  /** Distinct lines, which is what the nav badge counts. */
  lineCount: number;
  /** Sum of quantities — "5 items", not "2 lines". */
  unitCount: number;
  /** The server's `total`, verbatim. Includes unavailable lines. */
  total: Decimal;
  /** Only the orderable lines. This is what checkout will actually charge. */
  orderableTotal: Decimal;
  blockedItems: CartItem[];
  /** True when checkout will refuse: any line unorderable, or nothing to place. */
  isBlocked: boolean;
  isEmpty: boolean;
}
