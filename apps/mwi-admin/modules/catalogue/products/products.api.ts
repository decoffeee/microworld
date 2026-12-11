import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { toMoneyString } from "@/lib/money";
import {
  isPageOutOfRange,
  listParams,
  toQuery,
  type PageRequest,
} from "@/lib/pagination";

import { productsErrorCode, productsHttpStatus } from "./products.constants";
import {
  axisValuesToIds,
  facetValuesToIds,
  specGroupsToRows,
} from "./products.utils";
import type {
  AttributeValueIdsPayload,
  Image,
  ProductAdminDetail,
  ProductAdminOrdering,
  ProductAdminRow,
  ProductBasicsFormValues,
  RelatedFormValues,
  RelatedLink,
  SpecGroupFormValue,
  VariantAdmin,
  VariantFormValues,
} from "./products.types";

/**
 * Products' API layer — the same shape as `taxonomy.api.ts`: real signatures,
 * real calls against `@/lib/api`, contract `inventory` 1.16.1.
 *
 * **Every function's docblock names its method, its path and its error
 * codes** — the codes especially, since nothing in a body reveals them.
 *
 * ## Return shapes that are not what the path suggests
 *
 * Both wholesale `PUT`s (specifications, attributes) return the whole
 * `ProductAdminDetail`; the related `POST` returns a `RelatedLink`, not a
 * display row.
 *
 * ## Three mappings this layer owns, so no component sees them
 *
 * 1. **`attribute_value_ids` on write, `coordinates` on read.** A variant's
 *    `axisValues` and the Filters card's `facetValues` are both flattened
 *    here, in `products.utils.ts`'s helpers — never assembled inline in a
 *    component.
 * 2. **`display_order` from array position** on the specifications `PUT`.
 * 3. **The out-of-range-page 404.** `inventory` §9: a `?page=` beyond the
 *    last page returns the generic `NOT_FOUND`, not an empty page. `list`
 *    below is the one place that catches it and hands `DataTableShell` an
 *    empty page instead of an error — `lib/pagination.ts`'s
 *    `isPageOutOfRange` is the shared test, reused rather than reimplemented.
 */

/**
 * The shape of `?status=` / `?category=` / `?brand=` / `?q=` / `?featured=` /
 * `?ordering=`. Documentation only — `DataTableShell`'s own `FilterState` is a
 * generic `Record<string, unknown>`, so `listProducts` accepts that and sends
 * whatever the toolbar collected straight through as query params.
 *
 * `featured` is the string `"true"` or `"false"` (`false` = not featured since
 * 1.13.0); anything else is a 400, so absence — not an empty string — is
 * "any".
 */
export interface ProductListFilters {
  status?: string;
  category?: string;
  brand?: string;
  q?: string;
  featured?: "true" | "false";
  ordering?: ProductAdminOrdering;
}

/**
 * `GET /inventory/products/` — **paginated**, `?page_size=` via
 * `listParams()` (this backend wants `page_size`, not `pageSize`), flattened
 * onto the query by `toQuery()`. `ordering` rides in `filters`, which reaches
 * the wire unrenamed.
 */
export async function listProducts(
  request: PageRequest,
): Promise<{ rows: ProductAdminRow[]; total: number }> {
  try {
    const response = (await api.get<ProductAdminRow[]>("/inventory/products/", {
      params: toQuery(listParams(request)),
    })) as ApiResponse<ProductAdminRow[]>;
    const rows = response.data ?? [];
    return { rows, total: response.meta?.count ?? rows.length };
  } catch (error) {
    // The 404-on-out-of-range-page absorbed here — see the module docblock.
    if (isPageOutOfRange(listStatus(error), request.page)) {
      return { rows: [], total: 0 };
    }
    throw error;
  }
}

/** `GET /inventory/products/<id>/`. */
export async function getProduct(id: string): Promise<ProductAdminDetail> {
  const { data } = await api.get<ProductAdminDetail>(
    `/inventory/products/${id}/`,
  );
  return data;
}

/**
 * `POST /inventory/products/` → **201**, a draft. Takes every field the
 * `PATCH` does, so the editor's first save sends the whole record at once.
 */
export async function createProduct(
  values: ProductBasicsFormValues,
): Promise<ProductAdminDetail> {
  const { data } = await api.post<ProductAdminDetail>(
    "/inventory/products/",
    values,
  );
  return data;
}

/**
 * `PATCH /inventory/products/<id>/` → 200.
 *
 * `status` is never sent from here — publish/archive are their own actions.
 * `product_type` is never sent — it is auto-copied from `category`.
 */
export async function updateProduct(
  id: string,
  values: ProductBasicsFormValues,
): Promise<ProductAdminDetail> {
  const { data } = await api.patch<ProductAdminDetail>(
    `/inventory/products/${id}/`,
    values,
  );
  return data;
}

/**
 * `DELETE /inventory/products/<id>/` — **superadmin**. 200, empty `data`,
 * never 204. `INVENTORY_PRODUCT_DELETE_BLOCKED` (400) unless draft, never
 * published, and free of stock movements anywhere on its variants.
 */
export async function removeProduct(id: string): Promise<void> {
  await api.delete(`/inventory/products/${id}/`);
}

/** `POST /inventory/products/<id>/publish/`. `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400). */
export async function publishProduct(id: string): Promise<ProductAdminDetail> {
  const { data } = await api.post<ProductAdminDetail>(
    `/inventory/products/${id}/publish/`,
  );
  return data;
}

/** `POST /inventory/products/<id>/archive/`. `INVENTORY_PRODUCT_STATUS_INVALID` (400). */
export async function archiveProduct(id: string): Promise<ProductAdminDetail> {
  const { data } = await api.post<ProductAdminDetail>(
    `/inventory/products/${id}/archive/`,
  );
  return data;
}

// ─── Specifications ──────────────────────────────────────────────────────

/**
 * `PUT /inventory/products/<id>/specifications/` — replaces wholesale.
 * Sends a **bare array**; `display_order` comes from position. Returns the
 * whole `ProductAdminDetail`. `INVENTORY_PRODUCT_SPEC_DUPLICATE` (400).
 */
export async function replaceSpecifications(
  id: string,
  groups: SpecGroupFormValue[],
): Promise<ProductAdminDetail> {
  const { data } = await api.put<ProductAdminDetail>(
    `/inventory/products/${id}/specifications/`,
    specGroupsToRows(groups),
  );
  return data;
}

// ─── Attributes ──────────────────────────────────────────────────────────

/**
 * `PUT /inventory/products/<id>/attributes/` — replaces wholesale. Sends
 * `attribute_value_ids: string[]`, never objects. Every id must belong to
 * the product's type and must **not** be a variant-axis attribute —
 * `INVENTORY_VARIANT_COORDINATES_INVALID` otherwise, prevented by construction
 * in the Filters card (axis attributes are never rendered there). Returns
 * the whole `ProductAdminDetail`.
 */
export async function replaceAttributes(
  id: string,
  facetValues: Record<string, string[]>,
): Promise<ProductAdminDetail> {
  const payload: AttributeValueIdsPayload = {
    attribute_value_ids: facetValuesToIds(facetValues),
  };
  const { data } = await api.put<ProductAdminDetail>(
    `/inventory/products/${id}/attributes/`,
    payload,
  );
  return data;
}

// ─── Variants ────────────────────────────────────────────────────────────

/**
 * `POST /inventory/products/<id>/variants/`. `attribute_value_ids`, not
 * `coordinates` — see the module docblock.
 */
export async function createVariant(
  productId: string,
  values: VariantFormValues,
): Promise<VariantAdmin> {
  const { data } = await api.post<VariantAdmin>(
    `/inventory/products/${productId}/variants/`,
    toVariantWriteInput(values),
  );
  return data;
}

/** `PATCH /inventory/variants/<id>/`. Sending `attribute_value_ids` replaces the set wholesale. */
export async function updateVariant(
  id: string,
  values: VariantFormValues,
): Promise<VariantAdmin> {
  const { data } = await api.patch<VariantAdmin>(
    `/inventory/variants/${id}/`,
    toVariantWriteInput(values),
  );
  return data;
}

/**
 * What a variant write actually puts on the wire — the api layer's own type;
 * `toVariantWriteInput` below is its only producer.
 */
interface VariantWriteInput {
  sku: string;
  name_suffix: string;
  attribute_value_ids: string[];
  price: string;
  compare_at_price: string | null;
  cost_price: string | null;
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
}

/** Money as strings on the wire (`inventory` §9) — never a native float. */
function toVariantWriteInput(values: VariantFormValues): VariantWriteInput {
  return {
    sku: values.sku.trim().toUpperCase(),
    name_suffix: values.name_suffix,
    attribute_value_ids: axisValuesToIds(values.axisValues),
    price: toMoneyString(values.price === "" ? 0 : values.price),
    compare_at_price:
      values.compare_at_price === ""
        ? null
        : toMoneyString(values.compare_at_price),
    cost_price:
      values.cost_price === "" ? null : toMoneyString(values.cost_price),
    low_stock_threshold: values.low_stock_threshold,
    is_default: values.is_default,
    is_active: values.is_active,
    barcode: values.barcode,
    weight_grams: values.weight_grams,
  };
}

/**
 * `DELETE /inventory/variants/<id>/` — **superadmin**. Its bound images are
 * deleted with it (the detail, which carries `images`, must be refetched).
 * `INVENTORY_VARIANT_DELETE_BLOCKED` is **409**;
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) on a published product's last
 * active variant, or when the variant's images are the product's last.
 */
export async function removeVariant(id: string): Promise<void> {
  await api.delete(`/inventory/variants/${id}/`);
}

/**
 * `POST /inventory/variants/<id>/stock-movements/` with `reason: "initial"` —
 * the opening stock of a variant the editor has just created.
 *
 * Stock is ledger-only (`stock_cached` is derived), so "this variant starts
 * with 12" is a movement, not a field. It lives here rather than in the stock
 * module because it is the tail of a variant create: one positive quantity,
 * one fixed reason, no direction to choose. Every other movement goes through
 * the ledger screen. `INVENTORY_STOCK_QUANTITY_INVALID` (400) for a zero.
 */
export async function recordOpeningStock(
  variantId: string,
  quantity: number,
): Promise<void> {
  await api.post(`/inventory/variants/${variantId}/stock-movements/`, {
    quantity,
    reason: "initial",
    reference: "",
    note: "Opening stock, entered with the variant.",
  });
}

// ─── Images ──────────────────────────────────────────────────────────────

export interface ImageUploadInput {
  file: File;
  alt_text: string;
  variant?: string | null;
  display_order?: number;
  is_primary?: boolean;
}

/**
 * `POST /inventory/products/<id>/images/` — multipart.
 *
 * No `Content-Type` header is set by hand: the multipart boundary is
 * generated with the `FormData` body, and a header written here would omit
 * it, so the request arrives unparseable and every field is rejected at once.
 */
export async function uploadImage(
  productId: string,
  input: ImageUploadInput,
): Promise<Image> {
  const form = new FormData();
  form.append("image", input.file);
  form.append("alt_text", input.alt_text);
  if (input.variant) form.append("variant", input.variant);
  if (input.display_order !== undefined) {
    form.append("display_order", String(input.display_order));
  }
  if (input.is_primary !== undefined) {
    form.append("is_primary", String(input.is_primary));
  }
  const { data } = await api.post<Image>(
    `/inventory/products/${productId}/images/`,
    form,
  );
  return data;
}

/**
 * `PATCH /inventory/images/<id>/` — **metadata only**. The file is immutable;
 * there is no "replace", only remove and re-upload.
 */
export async function updateImage(
  id: string,
  values: { alt_text?: string; display_order?: number; is_primary?: boolean },
): Promise<Image> {
  const { data } = await api.patch<Image>(`/inventory/images/${id}/`, values);
  return data;
}

/**
 * `DELETE /inventory/images/<id>/` — admin-available, **not**
 * superadmin-gated. Deleting a published product's last image reuses
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED`.
 */
export async function removeImage(id: string): Promise<void> {
  await api.delete(`/inventory/images/${id}/`);
}

// ─── Related ─────────────────────────────────────────────────────────────

/**
 * `POST /inventory/products/<id>/related/` → 201 `RelatedLink` (not a display
 * row — re-read the detail). `relation` defaults to `similar`.
 * `INVENTORY_RELATED_SELF_LINK` / `_DUPLICATE` (400); `VALIDATION_ERROR` (400)
 * for a missing / non-UUID `to_product` or an unknown `relation`; `NOT_FOUND`
 * (404) only for a well-formed `to_product` that does not exist.
 */
export async function createRelated(
  productId: string,
  values: RelatedFormValues,
): Promise<RelatedLink> {
  const { data } = await api.post<RelatedLink>(
    `/inventory/products/${productId}/related/`,
    values,
  );
  return data;
}

/**
 * `DELETE /inventory/related/<link_id>/` — the **link's** id, not the
 * product's. Admin-available, not superadmin-gated.
 */
export async function removeRelated(linkId: string): Promise<void> {
  await api.delete(`/inventory/related/${linkId}/`);
}

// ─── Shared ──────────────────────────────────────────────────────────────

/** A `NOT_FOUND` envelope is a 404 even if the transport hid the status. */
function listStatus(error: unknown): number | undefined {
  return (
    productsHttpStatus(error) ??
    (productsErrorCode(error) === "NOT_FOUND" ? 404 : undefined)
  );
}
