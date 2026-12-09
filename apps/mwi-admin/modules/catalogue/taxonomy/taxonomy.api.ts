import { api } from "@/lib/api";

import type {
  Attribute,
  AttributeFormValues,
  AttributeValue,
  AttributeValueFormValues,
  Brand,
  BrandFormValues,
  Category,
  CategoryFormValues,
  Department,
  DepartmentFormValues,
  ProductType,
  ProductTypeFormValues,
} from "./taxonomy.types";

/**
 * The taxonomy's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies. Nothing above this file knows the data is
 * All twenty-five functions now call the real API. `taxonomy.fixtures.ts` was
 * deleted at the Phase 10 cutover.
 *
 * ## Why this is not six `createResourceApi` calls
 *
 * It will be, at the cutover — the shape below is deliberately the same one
 * `createResourceApi` produces (`list` / `create` / `update` / `remove`), so
 * swapping is mechanical:
 *
 * ```ts
 * const departments = createResourceApi<Department, DepartmentFormValues>({
 *   client: api,
 *   basePath: "/inventory/departments",
 * });
 * ```
 *
 * Until then a stubbed `createResourceApi` would mean constructing an Axios
 * instance's worth of fake around a primitive whose whole job is to talk to a
 * real one. Hand-written functions with the identical surface are honest about
 * being stubs and cost nothing to replace.
 *
 * **`get` is deliberately absent from all six.** §9: *"Taxonomy resources have
 * no single-record GET — read from the list."* Offering one here would invite a
 * detail fetch that cannot exist.
 *
 * ## Three mappings this layer owns, so no form sees them
 *
 * 1. **`""` → `null`** for a category's `parent` and `product_type`. A `Select`
 *    cannot hold `null`, and the API distinguishes "no parent" (a root) from
 *    "not sent". The form uses empty strings; the wire gets nulls.
 * 2. **`multipart/form-data` for a brand logo**, and only when a `File` is
 *    actually present — `logo: null` means *unchanged*, not *clear it*. There is
 *    no way to clear a logo through the API, so sending an empty field would
 *    either 400 or silently do nothing.
 * 3. **`value_number` is never sent.** It is derived from `value_text`, and the
 *    form type does not carry it.
 */

// ─── Departments ─────────────────────────────────────────────────────────────

/** `GET /inventory/departments/` — **unpaginated, all statuses.** */
export async function listDepartments(): Promise<Department[]> {
  const { data } = await api.get<Department[]>("/inventory/departments/");
  return data ?? [];
}

/** `POST /inventory/departments/` → **201**. */
export async function createDepartment(
  values: DepartmentFormValues,
): Promise<Department> {
  const { data } = await api.post<Department>(
    "/inventory/departments/",
    values,
  );
  return data;
}

/** `PATCH /inventory/departments/<id>/` → 200. */
export async function updateDepartment(
  id: string,
  values: DepartmentFormValues,
): Promise<Department> {
  const { data } = await api.patch<Department>(
    `/inventory/departments/${id}/`,
    values,
  );
  return data;
}

/**
 * `DELETE /inventory/departments/<id>/` — **superadmin only.**
 *
 * 200 with an empty `data` and a confirmation message, never 204.
 * `INVENTORY_DEPARTMENT_IN_USE` (**409**) while categories reference it.
 */
export async function removeDepartment(id: string): Promise<void> {
  await api.delete(`/inventory/departments/${id}/`);
}

// ─── Categories ──────────────────────────────────────────────────────────────

/**
 * `GET /inventory/categories/` — **the full tree, flat**, all statuses.
 *
 * Rebuild the hierarchy from `parent`; `buildCategoryTree` in
 * `taxonomy.utils.ts` does it.
 */
export async function listCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/inventory/categories/");
  return data ?? [];
}

/**
 * `POST /inventory/categories/` → **201**.
 *
 * A `Select` cannot hold null, and `""` is not the same as absent — so `parent`
 * and `product_type` are mapped to `null` here rather than in the form.
 */
export async function createCategory(
  values: CategoryFormValues,
): Promise<Category> {
  const { data } = await api.post<Category>("/inventory/categories/", {
    ...values,
    parent: values.parent || null,
    product_type: values.product_type || null,
  });
  return data;
}

/** `PATCH /inventory/categories/<id>/` → 200. Same null mapping. */
export async function updateCategory(
  id: string,
  values: CategoryFormValues,
): Promise<Category> {
  const { data } = await api.patch<Category>(`/inventory/categories/${id}/`, {
    ...values,
    parent: values.parent || null,
    product_type: values.product_type || null,
  });
  return data;
}

/**
 * `PATCH /inventory/categories/<id>/` for a **reorder only**.
 *
 * A separate function rather than a partial `updateCategory`, because a
 * drag-to-reorder is a different act: it sends two fields, runs without a form,
 * and must not carry a stale `product_type` from a row the operator has not
 * opened. Sending the whole shape would be how a drag silently changes a
 * category's type.
 */
export async function reorderCategory(
  id: string,
  input: { parent: string | null; display_order: number },
): Promise<Category> {
  const { data } = await api.patch<Category>(
    `/inventory/categories/${id}/`,
    input,
  );
  return data;
}

/**
 * `PATCH /inventory/categories/<id>/` — the header image alone.
 *
 * A file goes multipart with exactly one part (core refuses two); `null` goes
 * as JSON and removes the image (JPEG/PNG/WEBP, ≤ 5 MB, ≤ 40 megapixels).
 */
export async function setCategoryImage(
  id: string,
  file: File | null,
): Promise<Category> {
  if (file === null) {
    const { data } = await api.patch<Category>(`/inventory/categories/${id}/`, {
      image: null,
    });
    return data;
  }
  const body = new FormData();
  body.append("image", file);
  const { data } = await api.patch<Category>(
    `/inventory/categories/${id}/`,
    body,
  );
  return data;
}

/** `DELETE /inventory/categories/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeCategory(id: string): Promise<void> {
  await api.delete(`/inventory/categories/${id}/`);
}

// ─── Brands ──────────────────────────────────────────────────────────────────

/**
 * `multipart/form-data` for a brand, used only when a logo file is present.
 *
 * **No hand-written `Content-Type`.** The multipart boundary is generated with
 * the body; setting the header by hand omits it and every field fails at once.
 */
function toFormData(values: BrandFormValues): FormData {
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (key === "remove_logo" || value === null || value === undefined)
      continue;
    body.append(key, value instanceof File ? value : String(value));
  }
  return body;
}

/**
 * The JSON body when no new file is chosen. An unchanged logo is never sent;
 * `remove_logo` becomes `logo: null`, which clears it (1.3.0).
 */
function withoutLogo(values: BrandFormValues): Record<string, unknown> {
  const { logo: _file, remove_logo, ...rest } = values;
  return remove_logo ? { ...rest, logo: null } : rest;
}

/**
 * `GET /inventory/brands/` — unpaginated, active **and** inactive.
 *
 * The list is the read surface: an edit form is populated from the row already
 * in hand. `is_active` is a
 * field to render and filter on client-side, never a server filter.
 */
export async function listBrands(): Promise<Brand[]> {
  const { data } = await api.get<Brand[]>("/inventory/brands/");
  return data ?? [];
}

/**
 * `POST /inventory/brands/` → **201**. Multipart when a logo is attached.
 *
 * **Only send the file when there is one.** `logo: null` means *unchanged*; the
 * API has no way to clear a logo, so an empty field is at best a no-op.
 */
export async function createBrand(values: BrandFormValues): Promise<Brand> {
  const { data } = values.logo
    ? await api.post<Brand>("/inventory/brands/", toFormData(values))
    : await api.post<Brand>("/inventory/brands/", withoutLogo(values));
  return data;
}

/** `PATCH /inventory/brands/<id>/` → 200. Same multipart rule. */
export async function updateBrand(
  id: string,
  values: BrandFormValues,
): Promise<Brand> {
  const { data } = values.logo
    ? await api.patch<Brand>(`/inventory/brands/${id}/`, toFormData(values))
    : await api.patch<Brand>(`/inventory/brands/${id}/`, withoutLogo(values));
  return data;
}

/** `DELETE /inventory/brands/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeBrand(id: string): Promise<void> {
  await api.delete(`/inventory/brands/${id}/`);
}

// ─── Product types ───────────────────────────────────────────────────────────

/** `GET /inventory/product-types/` — admin-facing only, never on the storefront. */
export async function listProductTypes(): Promise<ProductType[]> {
  const { data } = await api.get<ProductType[]>("/inventory/product-types/");
  return data ?? [];
}

/**
 * `POST /inventory/product-types/` → **201**.
 *
 * Only `name` and `description` are writable (§"The six taxonomy resources").
 */
export async function createProductType(
  values: ProductTypeFormValues,
): Promise<ProductType> {
  const { data } = await api.post<ProductType>(
    "/inventory/product-types/",
    values,
  );
  return data;
}

/** `PATCH /inventory/product-types/<id>/` → 200. */
export async function updateProductType(
  id: string,
  values: ProductTypeFormValues,
): Promise<ProductType> {
  const { data } = await api.patch<ProductType>(
    `/inventory/product-types/${id}/`,
    values,
  );
  return data;
}

/**
 * `DELETE /inventory/product-types/<id>/` — **superadmin only.**
 *
 * `INVENTORY_PRODUCT_TYPE_IN_USE` (409) while any **category, attribute or
 * product** references it — three ways to be blocked, so the dialog has to name
 * which.
 */
export async function removeProductType(id: string): Promise<void> {
  await api.delete(`/inventory/product-types/${id}/`);
}

// ─── Attributes ──────────────────────────────────────────────────────────────

/** `GET /inventory/attributes/?product_type=<uuid>` — unpaginated. */
export async function listAttributes(
  productTypeId: string,
): Promise<Attribute[]> {
  const { data } = await api.get<Attribute[]>("/inventory/attributes/", {
    params: { product_type: productTypeId },
  });
  return data ?? [];
}

/**
 * `POST /inventory/attributes/` → **201**.
 *
 * `product_type` is part of the body, not the path — an attribute belongs to a
 * type but is created against the collection.
 */
export async function createAttribute(
  values: AttributeFormValues,
): Promise<Attribute> {
  const { data } = await api.post<Attribute>("/inventory/attributes/", values);
  return data;
}

/**
 * `PATCH /inventory/attributes/<id>/` → 200.
 *
 * `value_type` is **immutable once any value exists** →
 * `INVENTORY_ATTRIBUTE_TYPE_LOCKED` (400). The form disables the control rather
 * than relying on the refusal, because by then the operator has already decided.
 */
export async function updateAttribute(
  id: string,
  values: AttributeFormValues,
): Promise<Attribute> {
  const { data } = await api.patch<Attribute>(
    `/inventory/attributes/${id}/`,
    values,
  );
  return data;
}

/** `DELETE /inventory/attributes/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeAttribute(id: string): Promise<void> {
  await api.delete(`/inventory/attributes/${id}/`);
}

// ─── Attribute values ────────────────────────────────────────────────────────

/** `GET /inventory/attribute-values/?attribute=<uuid>` — unpaginated. */
export async function listAttributeValues(
  attributeId: string,
): Promise<AttributeValue[]> {
  const { data } = await api.get<AttributeValue[]>(
    "/inventory/attribute-values/",
    { params: { attribute: attributeId } },
  );
  return data ?? [];
}

/**
 * `POST /inventory/attribute-values/` → **201**.
 *
 * `INVENTORY_ATTRIBUTE_VALUE_INVALID` (400) when `value_text` does not parse as
 * the attribute's `value_type` — **or is not `true`/`false` for a boolean**,
 * which is the case a "just type it" field gets wrong.
 */
export async function createAttributeValue(
  values: AttributeValueFormValues,
): Promise<AttributeValue> {
  const { data } = await api.post<AttributeValue>(
    "/inventory/attribute-values/",
    values,
  );
  return data;
}

/** `PATCH /inventory/attribute-values/<id>/` → 200. */
export async function updateAttributeValue(
  id: string,
  values: AttributeValueFormValues,
): Promise<AttributeValue> {
  const { data } = await api.patch<AttributeValue>(
    `/inventory/attribute-values/${id}/`,
    values,
  );
  return data;
}

/** `DELETE /inventory/attribute-values/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeAttributeValue(id: string): Promise<void> {
  await api.delete(`/inventory/attribute-values/${id}/`);
}
