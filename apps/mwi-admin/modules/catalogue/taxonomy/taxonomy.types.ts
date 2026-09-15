/**
 * The six taxonomy resources, typed from `docs/api-contracts/inventory.md` §4 —
 * which is `inventory/INTEGRATION.md` §4, the only authority on a payload shape.
 *
 * ## What the six have in common, and why it shapes every screen here
 *
 * - **Unpaginated.** Every list is a bare array with `meta: {}`.
 * - **No single-record GET.** *The list is the read surface* (§9), so every edit
 *   form is populated from the row already in hand. That is what makes
 *   `ModalTableShell` the right shell for the flat tabs.
 * - **Active *and* inactive rows come back.** `is_active` is a field to render
 *   and filter client-side, never a server filter.
 * - **Slugs are client-supplied** (§3) — never generated from the name. A
 *   duplicate is a plain `VALIDATION_ERROR`, not a domain code.
 * - **Every delete is superadmin-only**, and a conflict is a **409** naming what
 *   still references the row.
 */

export interface Department {
  id: string;
  name: string;
  /** Client-supplied. Never derived from `name`. */
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  department: string;
  /** `null` on a root. */
  parent: string | null;
  /**
   * **`null` on a structural parent.**
   *
   * Only a category *with* a product type — a "leaf" — can hold products. This
   * one field is the most consequential thing on the tree screen, because a
   * structural category **silently** cannot hold products and nothing else in
   * the response says so.
   *
   * It **locks once products exist** in the category
   * (`INVENTORY_CATEGORY_TYPE_LOCKED`).
   */
  product_type: string | null;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  /**
   * A **storage path, not a URL** — unusable in an `<img src>`.
   *
   * Render from `/inventory/brands/<id>/logo/` instead. Deactivating a brand
   * **404s that endpoint**, so an inactive row must not show a broken image.
   */
  logo: string | null;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductType {
  id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Attribute {
  id: string;
  product_type: string;
  name: string;
  /** ASCII snake_case, unique per product type. */
  code: string;
  /** **Immutable once any value exists** (`INVENTORY_ATTRIBUTE_TYPE_LOCKED`). */
  value_type: AttributeValueType;
  unit: string;
  /** A storefront facet. */
  is_filterable: boolean;
  /** A variant axis — it picks a variant. See the note in `taxonomy.constants.ts`. */
  is_variant_axis: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface AttributeValue {
  id: string;
  attribute: string;
  value_text: string;
  /**
   * **Server-derived from `value_text` and read-only** — never sent. Serialized
   * as a decimal string (`"16.000"`) for integer and decimal attributes, `null`
   * otherwise.
   */
  value_number: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type AttributeValueType = "text" | "integer" | "decimal" | "boolean";

// ─── Form value shapes ───────────────────────────────────────────────────────
//
// Each extends `Record<string, unknown>` because `FormWrapper`'s generic is
// constrained to it — the one place the repo's no-index-signature rule gives
// way, and only for *form values*. The six interfaces above are plain.

export interface DepartmentFormValues extends Record<string, unknown> {
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

export interface CategoryFormValues extends Record<string, unknown> {
  name: string;
  slug: string;
  department: string;
  /** `""` for a root — `Select` cannot hold `null`. Mapped at the API layer. */
  parent: string;
  /** `""` for a structural category. Mapped at the API layer. */
  product_type: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

export interface BrandFormValues extends Record<string, unknown> {
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  /**
   * A `File` in the form, `multipart/form-data` on the wire — **and `null` when
   * unchanged**, which is what stops an edit from clearing a logo it never
   * touched.
   *
   * JPEG/PNG/WEBP, **≤ 2 MB** — note that is the *logo* limit; a product image
   * is 5 MB.
   */
  logo: File | null;
}

export interface ProductTypeFormValues extends Record<string, unknown> {
  name: string;
  description: string;
}

export interface AttributeFormValues extends Record<string, unknown> {
  product_type: string;
  name: string;
  code: string;
  value_type: AttributeValueType;
  unit: string;
  is_filterable: boolean;
  is_variant_axis: boolean;
  display_order: number;
}

export interface AttributeValueFormValues extends Record<string, unknown> {
  attribute: string;
  value_text: string;
  display_order: number;
  // `value_number` is absent on purpose — it is server-derived.
}

/** A category with its children resolved, for the tree. */
export interface CategoryNode extends Category {
  children: CategoryNode[];
  /** 1 for a root. The API caps the tree at 3. */
  depth: number;
}
