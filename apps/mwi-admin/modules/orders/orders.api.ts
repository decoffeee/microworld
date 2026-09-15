import { listParams } from "@/lib/pagination";

import * as fixtures from "./orders.fixtures";
import type {
  CustomerOption,
  FeeInput,
  OrderAdminDetail,
  OrderAdminRow,
  OrderQueueFilters,
  PaymentInput,
  PaymentRecord,
  PlaceInput,
  TransitionInput,
  VariantOption,
} from "./orders.types";

/**
 * The orders module's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies. **Delete `orders.fixtures.ts` in the same
 * commit that swaps these bodies** (Phase 10).
 *
 * ## The one thing this layer exists to get right
 *
 * §3 says *"Cancel, return, fee, and transition responses carry the full
 * refreshed order detail — re-render from the response, no follow-up GET
 * needed."*
 *
 * **Payments are not in that list.** §7 is explicit: *"Returns: 201
 * PaymentRecord. **Re-fetch the order** (or read its refreshed detail) for the
 * re-derived `payment_status` and `amount_paid`."*
 *
 * So `transition` and `setFee` return an `OrderAdminDetail` and
 * `addPayment` returns only the record. That asymmetry is the whole reason the
 * hooks treat the three differently, and getting it wrong leaves
 * `payment_status` stale on screen after the very action that changed it.
 */

/**
 * `GET /orders/admin/` — **paginated, newest first, no sort param.**
 *
 * ```ts
 * export async function listOrders(page: number, filters: OrderQueueFilters) {
 *   const response = (await api.get<OrderAdminRow[]>("/orders/admin/", {
 *     params: toQuery(listParams({ page, pageSize: 20, filters })),
 *   })) as ApiResponse<OrderAdminRow[]>;
 *   return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
 * }
 * ```
 *
 * `listParams` is not optional: `page_size` only reaches the wire through
 * `filters`, because `createResourceApi`'s `pageSize` is a name this backend
 * ignores.
 *
 * **`?status=` and `?payment_status=` are validated** — an invalid value is a
 * `VALIDATION_ERROR`, so the tabs are built from the enums and never from free
 * text. (Contrast `customers`, whose `?status=` fails open into "all".)
 */
export async function listOrders(
  page: number,
  pageSize: number,
  filters: OrderQueueFilters,
): Promise<{ rows: OrderAdminRow[]; total: number }> {
  // Built here even under fixtures, so the shape that reaches the wire at the
  // cutover is the shape this module has been exercising all along.
  const params = listParams({ page, pageSize, filters: { ...filters } });
  return fixtures.listOrders(params);
}

/**
 * `GET /orders/admin/<id>/`
 *
 * ```ts
 * const { data } = await api.get<OrderAdminDetail>(`/orders/admin/${id}/`);
 * return data;
 * ```
 */
export async function getOrder(id: string): Promise<OrderAdminDetail> {
  return fixtures.getOrder(id);
}

/**
 * `POST /orders/admin/<id>/transition/` — **returns the full refreshed order.**
 *
 * ```ts
 * const { data } = await api.post<OrderAdminDetail>(
 *   `/orders/admin/${id}/transition/`,
 *   input,
 * );
 * return data;
 * ```
 *
 * Only the edges in `TRANSITIONS` are accepted.
 * `ORDERS_ORDER_TRANSITION_INVALID` means the edge is not allowed **or the
 * status moved underneath the screen** — both mean "refresh", and neither can
 * double-apply, because the row is locked server-side.
 */
export async function transitionOrder(
  id: string,
  input: TransitionInput,
): Promise<OrderAdminDetail> {
  return fixtures.transitionOrder(id, input);
}

/**
 * `PATCH /orders/admin/<id>/` — **returns the full refreshed order.**
 *
 * ```ts
 * const { data } = await api.patch<OrderAdminDetail>(
 *   `/orders/admin/${id}/`,
 *   input,
 * );
 * return data;
 * ```
 *
 * Settable **only while `pending` or `confirmed`**
 * (`ORDERS_ORDER_FEE_LOCKED` after), re-settable as often as needed until then,
 * and **each set writes its own timeline row**. It recomputes `grand_total` and
 * **re-derives `payment_status`** — which is how a paid order becomes part-paid.
 */
export async function setDeliveryFee(
  id: string,
  input: FeeInput,
): Promise<OrderAdminDetail> {
  return fixtures.setDeliveryFee(id, input);
}

/**
 * `POST /orders/admin/<id>/payments/` → **201, and only the record.**
 *
 * ```ts
 * const { data } = await api.post<PaymentRecord>(
 *   `/orders/admin/${id}/payments/`,
 *   input,
 * );
 * return data;
 * ```
 *
 * **Append-only and permanent** — no edit, no delete. A correction is a
 * compensating record. **A negative `amount` is a refund.** Any status accepts
 * one: COD after delivery, a refund after cancellation.
 *
 * The caller must invalidate the order detail — see this file's docblock.
 */
export async function addPayment(
  id: string,
  input: PaymentInput,
): Promise<PaymentRecord> {
  return fixtures.addPayment(id, input);
}

/**
 * `POST /orders/admin/` → **201** with the order at `pending`.
 *
 * ```ts
 * const { data } = await api.post<OrderAdminDetail>("/orders/admin/", input);
 * return data;
 * ```
 *
 * `channel` must be `phone` or `walk_in` — **`online` is checkout-only**. Runs
 * the same one-transaction core as checkout: the order number, the price and
 * address snapshots, per-line stock consumption, an opening timeline row, the
 * customer's activity event, and one audit event. **No cart, and no price-drift
 * guard.**
 *
 * **An out-of-stock line blocks the whole placement** —
 * `ORDERS_CHECKOUT_STOCK_INSUFFICIENT` (409) with `details.sku`, and nothing was
 * created.
 */
export async function placeOrder(input: PlaceInput): Promise<OrderAdminDetail> {
  return fixtures.placeOrder(input);
}

/**
 * The customer picker's search — **`customers`' endpoint, not this app's.**
 *
 * ```ts
 * // GET /customers/admin/?q=… — paginated, so this is a server search.
 * const response = (await api.get("/customers/admin/", {
 *   params: toQuery(listParams({ page: 1, pageSize: 20, filters: { q } })),
 * })) as ApiResponse<CustomerAdminList[]>;
 * return (response.data ?? []).map(toOption);
 * ```
 *
 * A server search rather than a client filter over one page: the shop will have
 * more customers than a page holds, and `?q=` covers **name, email and phone**
 * with typo tolerance on the name.
 *
 * Phase 6 builds the real `customers` module on this endpoint. This function is
 * replaced by its export then — it lives here now only so the placement form is
 * not blocked on a phase that has not run.
 */
export async function searchCustomers(q: string): Promise<CustomerOption[]> {
  return fixtures.searchCustomers(q);
}

/**
 * The add-item modal's product search.
 *
 * > **This is deliberately two calls, and the contract is why.**
 * > `GET /inventory/products/?q=` searches name **or variant SKU** but returns
 * > `ProductAdminRow`, which carries **no variants** — only `variant_count`.
 * > The variants live on `GET /inventory/products/<id>/`. So there is no single
 * > control that picks a variant, and pretending otherwise would mean fetching a
 * > detail per search result.
 *
 * ```ts
 * const list = await api.get("/inventory/products/", { params: { q } });
 * // …then, on selection only:
 * const detail = await api.get(`/inventory/products/${id}/`);
 * ```
 */
export async function searchProducts(
  q: string,
): Promise<{ id: string; name: string; variant_count: number }[]> {
  return fixtures.searchProducts(q);
}

/** The second half of that pair: one product's purchasable variants. */
export async function listVariantsForProduct(
  productId: string,
): Promise<VariantOption[]> {
  return fixtures.listVariantsForProduct(productId);
}
