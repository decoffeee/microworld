// Type-only import: `ApiResponse` is how the envelope's `meta` is read off an
// Axios response. The app's `no-restricted-imports` rule exists to stop a
// component from building its own client — nothing is constructed here.

import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { listParams, toQuery } from "@/lib/pagination";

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
 * The orders module's API layer, against the real `orders` backend.
 *
 * Trailing slashes are mandatory throughout — Django redirects a path without
 * one, and a redirect drops the method on a POST.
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
 * `GET /inventory/products/<id>/`, narrowed to what the variant picker reads.
 *
 * The full shape is `ProductAdminDetail` over in `catalogue/products`. It is
 * restated rather than imported: this pair of functions is a stand-in until
 * that module exports its own picker (see `searchProducts` below), and a
 * cross-module type import would outlive the stand-in.
 */
interface ProductDetailResponse {
  name: string;
  variants: {
    id: string;
    sku: string;
    name_suffix: string;
    price: string;
    stock_cached: number;
  }[];
}

/**
 * `GET /orders/admin/` — **paginated, newest first, no sort param.**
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
  const response = (await api.get<OrderAdminRow[]>("/orders/admin/", {
    params: toQuery(listParams({ page, pageSize, filters: { ...filters } })),
  })) as ApiResponse<OrderAdminRow[]>;
  return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
}

/** `GET /orders/admin/<id>/` */
export async function getOrder(id: string): Promise<OrderAdminDetail> {
  const { data } = await api.get<OrderAdminDetail>(`/orders/admin/${id}/`);
  return data;
}

/**
 * `POST /orders/admin/<id>/transition/` — **returns the full refreshed order.**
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
  const { data } = await api.post<OrderAdminDetail>(
    `/orders/admin/${id}/transition/`,
    input,
  );
  return data;
}

/**
 * `PATCH /orders/admin/<id>/` — **returns the full refreshed order.**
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
  const { data } = await api.patch<OrderAdminDetail>(
    `/orders/admin/${id}/`,
    input,
  );
  return data;
}

/**
 * `POST /orders/admin/<id>/payments/` → **201, and only the record.**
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
  const { data } = await api.post<PaymentRecord>(
    `/orders/admin/${id}/payments/`,
    input,
  );
  return data;
}

/**
 * `POST /orders/admin/` → **201** with the order at `pending`.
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
  const { data } = await api.post<OrderAdminDetail>("/orders/admin/", input);
  return data;
}

/**
 * The customer picker's search — `GET /customers/admin/?q=…`, **`customers`'
 * endpoint, not this app's.**
 *
 * A server search rather than a client filter over one page: the shop will have
 * more customers than a page holds, and `?q=` covers **name, email and phone**
 * with typo tolerance on the name.
 *
 * Phase 6 builds the real `customers` module on this endpoint. This function is
 * replaced by its export then — it lives here now only so the placement form is
 * not blocked on a phase that has not run. The row carries more fields than the
 * picker needs, so it is narrowed to `CustomerOption` here.
 */
export async function searchCustomers(q: string): Promise<CustomerOption[]> {
  const response = (await api.get<CustomerOption[]>("/customers/admin/", {
    params: toQuery(listParams({ page: 1, pageSize: 20, filters: { q } })),
  })) as ApiResponse<CustomerOption[]>;
  return (response.data ?? []).map(({ id, name, email, phone }) => ({
    id,
    name,
    email,
    phone,
  }));
}

/**
 * The add-item modal's product search — `GET /inventory/products/?q=`.
 *
 * > **This is deliberately two calls, and the contract is why.**
 * > `GET /inventory/products/?q=` searches name **or variant SKU** but returns
 * > `ProductAdminRow`, which carries **no variants** — only `variant_count`.
 * > The variants live on `GET /inventory/products/<id>/`. So there is no single
 * > control that picks a variant, and pretending otherwise would mean fetching a
 * > detail per search result.
 *
 * `listVariantsForProduct` below is the second call, made on selection only.
 */
export async function searchProducts(
  q: string,
): Promise<{ id: string; name: string; variant_count: number }[]> {
  const { data } = await api.get<
    { id: string; name: string; variant_count: number }[]
  >("/inventory/products/", { params: { q } });
  return (data ?? []).map(({ id, name, variant_count }) => ({
    id,
    name,
    variant_count,
  }));
}

/**
 * The second half of that pair: one product's purchasable variants, from
 * `GET /inventory/products/<id>/`.
 *
 * The path is the one `searchProducts`' own note names — this function's
 * docblock never spelled out a method of its own.
 */
export async function listVariantsForProduct(
  productId: string,
): Promise<VariantOption[]> {
  const { data } = await api.get<ProductDetailResponse>(
    `/inventory/products/${productId}/`,
  );
  return (data.variants ?? []).map((variant) => ({
    variant: variant.id,
    product_name: data.name,
    variant_suffix: variant.name_suffix,
    sku: variant.sku,
    unit_price: variant.price,
    stock_cached: variant.stock_cached,
  }));
}
