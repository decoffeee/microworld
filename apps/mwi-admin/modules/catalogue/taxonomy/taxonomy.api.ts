import * as fixtures from "./taxonomy.fixtures";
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
 * fabricated. **Delete `taxonomy.fixtures.ts` in the same commit that swaps
 * these bodies** (Phase 10).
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

/**
 * `GET /inventory/departments/` — **unpaginated, all statuses.**
 *
 * ```ts
 * const { data } = await api.get<Department[]>("/inventory/departments/");
 * return data;
 * ```
 */
export async function listDepartments(): Promise<Department[]> {
  return fixtures.listDepartments();
}

/** `POST /inventory/departments/` → **201**. */
export async function createDepartment(
  values: DepartmentFormValues,
): Promise<Department> {
  return fixtures.createDepartment(values);
}

/** `PATCH /inventory/departments/<id>/` → 200. */
export async function updateDepartment(
  id: string,
  values: DepartmentFormValues,
): Promise<Department> {
  return fixtures.updateDepartment(id, values);
}

/**
 * `DELETE /inventory/departments/<id>/` — **superadmin only.**
 *
 * 200 with an empty `data` and a confirmation message, never 204.
 * `INVENTORY_DEPARTMENT_IN_USE` (**409**) while categories reference it.
 */
export async function removeDepartment(id: string): Promise<void> {
  return fixtures.removeDepartment(id);
}

// ─── Categories ──────────────────────────────────────────────────────────────

/**
 * `GET /inventory/categories/` — **the full tree, flat**, all statuses.
 *
 * Rebuild the hierarchy from `parent`; `buildCategoryTree` in
 * `taxonomy.utils.ts` does it.
 */
export async function listCategories(): Promise<Category[]> {
  return fixtures.listCategories();
}

/**
 * `POST /inventory/categories/` → **201**.
 *
 * ```ts
 * const { data } = await api.post<Category>("/inventory/categories/", {
 *   ...values,
 *   // A Select cannot hold null, and "" is not the same as absent.
 *   parent: values.parent || null,
 *   product_type: values.product_type || null,
 * });
 * ```
 */
export async function createCategory(
  values: CategoryFormValues,
): Promise<Category> {
  return fixtures.createCategory(values);
}

/** `PATCH /inventory/categories/<id>/` → 200. Same null mapping. */
export async function updateCategory(
  id: string,
  values: CategoryFormValues,
): Promise<Category> {
  return fixtures.updateCategory(id, values);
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
  return fixtures.reorderCategory(id, input);
}

/** `DELETE /inventory/categories/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeCategory(id: string): Promise<void> {
  return fixtures.removeCategory(id);
}

// ─── Brands ──────────────────────────────────────────────────────────────────

export async function listBrands(): Promise<Brand[]> {
  return fixtures.listBrands();
}

/**
 * `POST /inventory/brands/` → **201**. Multipart when a logo is attached.
 *
 * ```ts
 * export async function createBrand(values: BrandFormValues) {
 *   const { data } = values.logo
 *     ? await api.post<Brand>("/inventory/brands/", toFormData(values))
 *     : await api.post<Brand>("/inventory/brands/", withoutLogo(values));
 *   return data;
 * }
 * ```
 *
 * **Only send the file when there is one.** `logo: null` means *unchanged*; the
 * API has no way to clear a logo, so an empty field is at best a no-op.
 */
export async function createBrand(values: BrandFormValues): Promise<Brand> {
  return fixtures.createBrand(values);
}

/** `PATCH /inventory/brands/<id>/` → 200. Same multipart rule. */
export async function updateBrand(
  id: string,
  values: BrandFormValues,
): Promise<Brand> {
  return fixtures.updateBrand(id, values);
}

/** `DELETE /inventory/brands/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeBrand(id: string): Promise<void> {
  return fixtures.removeBrand(id);
}

// ─── Product types ───────────────────────────────────────────────────────────

/** `GET /inventory/product-types/` — admin-facing only, never on the storefront. */
export async function listProductTypes(): Promise<ProductType[]> {
  return fixtures.listProductTypes();
}

export async function createProductType(
  values: ProductTypeFormValues,
): Promise<ProductType> {
  return fixtures.createProductType(values);
}

export async function updateProductType(
  id: string,
  values: ProductTypeFormValues,
): Promise<ProductType> {
  return fixtures.updateProductType(id, values);
}

/**
 * `DELETE /inventory/product-types/<id>/` — **superadmin only.**
 *
 * `INVENTORY_PRODUCT_TYPE_IN_USE` (409) while any **category, attribute or
 * product** references it — three ways to be blocked, so the dialog has to name
 * which.
 */
export async function removeProductType(id: string): Promise<void> {
  return fixtures.removeProductType(id);
}

// ─── Attributes ──────────────────────────────────────────────────────────────

/** `GET /inventory/attributes/?product_type=<uuid>` — unpaginated. */
export async function listAttributes(
  productTypeId: string,
): Promise<Attribute[]> {
  return fixtures.listAttributes(productTypeId);
}

export async function createAttribute(
  values: AttributeFormValues,
): Promise<Attribute> {
  return fixtures.createAttribute(values);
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
  return fixtures.updateAttribute(id, values);
}

/** `DELETE /inventory/attributes/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeAttribute(id: string): Promise<void> {
  return fixtures.removeAttribute(id);
}

// ─── Attribute values ────────────────────────────────────────────────────────

/** `GET /inventory/attribute-values/?attribute=<uuid>` — unpaginated. */
export async function listAttributeValues(
  attributeId: string,
): Promise<AttributeValue[]> {
  return fixtures.listAttributeValues(attributeId);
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
  return fixtures.createAttributeValue(values);
}

export async function updateAttributeValue(
  id: string,
  values: AttributeValueFormValues,
): Promise<AttributeValue> {
  return fixtures.updateAttributeValue(id, values);
}

/** `DELETE /inventory/attribute-values/<id>/` — **superadmin only.** 409 `_IN_USE`. */
export async function removeAttributeValue(id: string): Promise<void> {
  return fixtures.removeAttributeValue(id);
}
