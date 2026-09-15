import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { toMoneyString } from "@/lib/money";
import {
  isPageOutOfRange,
  listParams,
  toQuery,
  type PageRequest,
} from "@/lib/pagination";

import { productsErrorCode } from "./products.constants";
import {
  axisValuesToIds,
  facetValuesToIds,
  specGroupsToRows,
} from "./products.utils";
import type {
  AttributeValueIdsPayload,
  Image,
  ProductAdminDetail,
  ProductAdminRow,
  ProductAttributeLink,
  ProductBasicsFormValues,
  ProductNewFormValues,
  RelatedFormValues,
  RelatedProductRef,
  SpecGroupFormValue,
  SpecificationRow,
  VariantAdmin,
  VariantFormValues,
} from "./products.types";

/**
 * Products' API layer — the same shape as `taxonomy.api.ts`: real signatures,
 * real calls against `@/lib/api`.
 *
 * **Every function's docblock still names its method, its path and its error
 * codes** — the codes especially, since nothing in a body reveals them. The
 * `api.*` examples those docblocks carried while the bodies were stubs are
 * gone: the four that were worth reading — the paginated list and its params,
 * the multipart image `POST`, the two collection-replacing `PUT`s — are now
 * the code directly below the prose that explains them.
 *
 * ## Three mappings this layer owns, so no component sees them
 *
 * 1. **`attribute_value_ids` on write, `coordinates` on read.** A variant's
 *    `axisValues` and the Attributes tab's `facetValues` are both flattened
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
 * The shape of `?status=` / `?category=` / `?brand=` / `?q=` / `?featured=`.
 * Documentation only — `DataTableShell`'s own `FilterState` is a generic
 * `Record<string, unknown>`, so `listProducts` accepts that and sends
 * whatever the toolbar collected straight through as query params.
 *
 * `featured` is a **string** (`"true"` or absent) — `inventory` §3: any
 * value other than `true`/`1` deactivates the filter rather than inverting
 * it, so the module never constructs a `boolean` here.
 */
export interface ProductListFilters {
  status?: string;
  category?: string;
  brand?: string;
  q?: string;
  featured?: string;
}

/**
 * `GET /inventory/products/` — **paginated**, `?page_size=` via
 * `listParams()` (this backend wants `page_size`, not `pageSize`), flattened
 * onto the query by `toQuery()`.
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
    if (isPageOutOfRange(fixtureStatus(error), request.page)) {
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

/** `POST /inventory/products/` → **201**, a draft. */
export async function createProduct(
  values: ProductNewFormValues,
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
 * Sends a **bare array**; `display_order` comes from position.
 */
export async function replaceSpecifications(
  id: string,
  groups: SpecGroupFormValue[],
): Promise<SpecificationRow[]> {
  const { data } = await api.put<SpecificationRow[]>(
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
 * on the Attributes tab (axis attributes are never rendered there).
 */
export async function replaceAttributes(
  id: string,
  facetValues: Record<string, string[]>,
): Promise<ProductAttributeLink[]> {
  const payload: AttributeValueIdsPayload = {
    attribute_value_ids: facetValuesToIds(facetValues),
  };
  const { data } = await api.put<ProductAttributeLink[]>(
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
 * What a variant write actually puts on the wire. Lived in
 * `products.fixtures.ts` until the cutover deleted it; it is the api layer's
 * type, and `toVariantWriteInput` below is its only producer.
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
    sku: values.sku,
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

/** `DELETE /inventory/variants/<id>/` — **superadmin**. `INVENTORY_VARIANT_DELETE_BLOCKED` is **409**. */
export async function removeVariant(id: string): Promise<void> {
  await api.delete(`/inventory/variants/${id}/`);
}

/**
 * `PATCH /inventory/variants/<id>/` with `{ is_active }` only — the Active
 * switch, and the "Deactivate instead" offer on a blocked delete
 * (`inventory` §7). A partial patch rather than a full `updateVariant` call:
 * neither site has the rest of the variant's fields in hand.
 */
export async function setVariantActive(
  id: string,
  isActive: boolean,
): Promise<VariantAdmin> {
  const { data } = await api.patch<VariantAdmin>(`/inventory/variants/${id}/`, {
    is_active: isActive,
  });
  return data;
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

/** `POST /inventory/products/<id>/related/`. `relation` defaults to `similar`. */
export async function createRelated(
  productId: string,
  values: RelatedFormValues,
): Promise<RelatedProductRef> {
  const { data } = await api.post<RelatedProductRef>(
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

function fixtureStatus(error: unknown): number | undefined {
  return productsErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}
