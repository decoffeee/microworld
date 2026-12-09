/**
 * The six taxonomy resources, typed from `docs/api-contracts/inventory.md` §4 —
 * which is `inventory/INTEGRATION.md` §4, the only authority on a payload shape.
 *
 * ## What the six have in common, and why it shapes every screen here
 *
 * - **Unpaginated.** Every list is a bare array with `meta: {}`.
 * - **The list is the read surface.** A single-record `GET <id>/` exists since
 *   1.3.0, but every edit form is still populated from the row already in
 *   hand — that is what makes `ModalTableShell` the right shell here.
 * - **Active *and* inactive rows come back.** `is_active` is a field to render
 *   and filter client-side, never a server filter.
 * - **Slugs are client-supplied** (§3) — the form offers one derived from the
 *   name, but the server never generates one. A duplicate is a plain
 *   `VALIDATION_ERROR`, not a domain code.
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
   * (`INVENTORY_CATEGORY_TYPE_LOCKED`) — `product_count` says so in advance.
   */
  product_type: string | null;
  name: string;
  slug: string;
  description: string;
  /** A bare storage path — not renderable. Render `image_url`. */
  image: string | null;
  /** The listing-header image: root-relative, versioned (`?v=`), or `null`. */
  image_url: string | null;
  /** ≤ 70. */
  meta_title: string;
  /** ≤ 160. */
  meta_description: string;
  display_order: number;
  is_active: boolean;
  /** Products placed directly here, any status. */
  product_count: number;
  /** This category and every descendant, any status. */
  product_count_total: number;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  /** A **storage path, not a URL** — unusable in an `<img src>`. */
  logo: string | null;
  /**
   * `/api/v1/inventory/brands/<id>/logo/?v=<version>`, or `null`. Render this,
   * never a hand-built path (the bare one is cached for a day). Deactivating a
   * brand **404s the endpoint**, so an inactive row shows no image.
   */
  logo_url: string | null;
  description: string;
  /** ≤ 70. */
  meta_title: string;
  /** ≤ 160. */
  meta_description: string;
  is_active: boolean;
  /** Products of this brand, any status. */
  product_count: number;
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
  /**
   * A variant axis — it picks a variant. See the note in `taxonomy.constants.ts`.
   * Like `product_type`, **immutable while any value is in use** (409).
   */
  is_variant_axis: boolean;
  /** `swatch` draws values as colour dots from `swatch_hex`. */
  display_as: AttributeDisplayAs;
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
  /** `#RRGGBB`, uppercase, or `""` when unset. Never `null`. */
  swatch_hex: string;
  display_order: number;
  /** Products using it, any status, product-level or via a variant. */
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export type AttributeValueType = "text" | "integer" | "decimal" | "boolean";

export type AttributeDisplayAs = "text" | "swatch";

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
  meta_title: string;
  meta_description: string;
  display_order: number;
  is_active: boolean;
}

export interface BrandFormValues extends Record<string, unknown> {
  name: string;
  slug: string;
  description: string;
  meta_title: string;
  meta_description: string;
  is_active: boolean;
  /**
   * A `File` in the form, `multipart/form-data` on the wire — **and `null` when
   * unchanged**, which is what stops an edit from clearing a logo it never
   * touched. One file per request, so it rides with the text fields.
   *
   * JPEG/PNG/WEBP, **≤ 2 MB** — the *logo* limit; other images are 5 MB.
   */
  logo: File | null;
  /** Clear the current logo (`logo: null` on the wire). Ignored when `logo` is set. */
  remove_logo: boolean;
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
  display_as: AttributeDisplayAs;
  display_order: number;
}

export interface AttributeValueFormValues extends Record<string, unknown> {
  attribute: string;
  value_text: string;
  /** `""` clears it. Only offered on a swatch attribute. */
  swatch_hex: string;
  display_order: number;
  // `value_number` is absent on purpose — it is server-derived.
}

/** A category with its children resolved, for the tree. */
export interface CategoryNode extends Category {
  children: CategoryNode[];
  /** 1 for a root. The API caps the tree at 3. */
  depth: number;
}
