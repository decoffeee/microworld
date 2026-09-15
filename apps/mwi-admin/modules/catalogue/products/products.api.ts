import { toMoneyString } from "@/lib/money";
import {
  isPageOutOfRange,
  listParams,
  type PageRequest,
} from "@/lib/pagination";

import * as fixtures from "./products.fixtures";
import { productsErrorCode } from "./products.constants";
import type { VariantWriteInput } from "./products.fixtures";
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
 * stubbed bodies. **Delete `products.fixtures.ts` in the same commit that
 * swaps these bodies** (Phase 10).
 *
 * **Every function names its method, its path and its error codes.** A full
 * `api.*` snippet is written out only where the call shape is not obvious from
 * that — the paginated list and its params, the multipart image `POST`, the
 * two collection-replacing `PUT`s. Spelling out
 * `api.delete("/inventory/products/<id>/")` eighteen times would be
 * boilerplate that hides the four that are worth reading.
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
 * `Record<string, unknown>`, so `listProducts` accepts that and narrows per
 * key in `products.fixtures.ts`, the same way the real client would send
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
 * `listParams()` (this backend wants `page_size`, not `pageSize`).
 *
 * ```ts
 * const { data, meta } = await api.get<ProductAdminRow[]>("/inventory/products/", {
 *   params: listParams({ page, pageSize, filters }).filters,
 * });
 * return { rows: data, total: meta.count };
 * ```
 */
export async function listProducts(
  request: PageRequest,
): Promise<{ rows: ProductAdminRow[]; total: number }> {
  const params = listParams(request);
  try {
    return await fixtures.listProducts({
      page: params.page,
      filters: params.filters,
    });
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
  return fixtures.getProduct(id);
}

/**
 * `POST /inventory/products/` → **201**, a draft.
 *
 * ```ts
 * const { data } = await api.post<ProductAdminDetail>(
 *   "/inventory/products/",
 *   values,
 * );
 * return data;
 * ```
 */
export async function createProduct(
  values: ProductNewFormValues,
): Promise<ProductAdminDetail> {
  return fixtures.createProduct(values);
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
  return fixtures.updateProduct(id, values);
}

/**
 * `DELETE /inventory/products/<id>/` — **superadmin**. 200, empty `data`,
 * never 204. `INVENTORY_PRODUCT_DELETE_BLOCKED` (400) unless draft, never
 * published, and free of stock movements anywhere on its variants.
 */
export async function removeProduct(id: string): Promise<void> {
  return fixtures.removeProduct(id);
}

/** `POST /inventory/products/<id>/publish/`. `INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400). */
export async function publishProduct(id: string): Promise<ProductAdminDetail> {
  return fixtures.publishProduct(id);
}

/** `POST /inventory/products/<id>/archive/`. `INVENTORY_PRODUCT_STATUS_INVALID` (400). */
export async function archiveProduct(id: string): Promise<ProductAdminDetail> {
  return fixtures.archiveProduct(id);
}

// ─── Specifications ──────────────────────────────────────────────────────

/**
 * `PUT /inventory/products/<id>/specifications/` — replaces wholesale.
 * Sends a **bare array**; `display_order` comes from position.
 *
 * ```ts
 * const { data } = await api.put<SpecificationRow[]>(
 *   `/inventory/products/${id}/specifications/`,
 *   specGroupsToRows(groups),
 * );
 * return data;
 * ```
 */
export async function replaceSpecifications(
  id: string,
  groups: SpecGroupFormValue[],
): Promise<SpecificationRow[]> {
  return fixtures.replaceSpecifications(id, specGroupsToRows(groups));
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
  return fixtures.replaceAttributes(id, payload.attribute_value_ids);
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
  return fixtures.createVariant(productId, toVariantWriteInput(values));
}

/** `PATCH /inventory/variants/<id>/`. Sending `attribute_value_ids` replaces the set wholesale. */
export async function updateVariant(
  id: string,
  values: VariantFormValues,
): Promise<VariantAdmin> {
  return fixtures.updateVariant(id, toVariantWriteInput(values));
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
  return fixtures.removeVariant(id);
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
  return fixtures.setVariantActive(id, isActive);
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
 * ```ts
 * const form = new FormData();
 * form.append("image", input.file);
 * form.append("alt_text", input.alt_text);
 * if (input.variant) form.append("variant", input.variant);
 * const { data } = await api.post<Image>(
 *   `/inventory/products/${productId}/images/`,
 *   form,
 * );
 * return data;
 * ```
 */
export async function uploadImage(
  productId: string,
  input: ImageUploadInput,
): Promise<Image> {
  return fixtures.uploadImage(productId, input);
}

/**
 * `PATCH /inventory/images/<id>/` — **metadata only**. The file is immutable;
 * there is no "replace", only remove and re-upload.
 */
export async function updateImage(
  id: string,
  values: { alt_text?: string; display_order?: number; is_primary?: boolean },
): Promise<Image> {
  return fixtures.updateImage(id, values);
}

/**
 * `DELETE /inventory/images/<id>/` — admin-available, **not**
 * superadmin-gated. Deleting a published product's last image reuses
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED`.
 */
export async function removeImage(id: string): Promise<void> {
  return fixtures.removeImage(id);
}

// ─── Related ─────────────────────────────────────────────────────────────

/** `POST /inventory/products/<id>/related/`. `relation` defaults to `similar`. */
export async function createRelated(
  productId: string,
  values: RelatedFormValues,
): Promise<RelatedProductRef> {
  return fixtures.createRelated(productId, values);
}

/**
 * `DELETE /inventory/related/<link_id>/` — the **link's** id, not the
 * product's. Admin-available, not superadmin-gated.
 */
export async function removeRelated(linkId: string): Promise<void> {
  return fixtures.removeRelated(linkId);
}

// ─── Shared ──────────────────────────────────────────────────────────────

function fixtureStatus(error: unknown): number | undefined {
  return productsErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}
