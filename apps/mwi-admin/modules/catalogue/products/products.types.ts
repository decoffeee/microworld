/**
 * Products, typed from `docs/api-contracts/inventory.md` §4 — the only
 * authority on the shape. Mirrors `taxonomy.types.ts`'s structure.
 *
 * ## The one mapping every type here has to carry
 *
 * `VariantCoordinate` (below) is the **read** shape — `attribute_id`,
 * `attribute_name`, `value_id`, `value`, one per axis. The **write** field is
 * `attribute_value_ids: string[]`, a flat array of `AttributeValue` UUIDs
 * (`inventory` §7, "Variants"). Sending `coordinates` back 400s. Every form
 * value shape below that touches coordinates uses a UI-only
 * `axisValues: Record<attributeId, valueId>` map instead, and
 * `products.utils.ts` flattens it to `attribute_value_ids` at the API
 * boundary — no component ever builds that array by hand.
 */

// ─── Read models ───────────────────────────────────────────────────────────

export type ProductStatus = "draft" | "published" | "archived";
export type RelatedRelation = "accessory" | "similar";
/** Derived server-side from `stock_cached` vs `low_stock_threshold`. Read-only. */
export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/** Admin product list `?ordering=`. Default `-created_at`; ties break on `id`. */
export type ProductAdminOrdering =
  | "name"
  | "-name"
  | "created_at"
  | "-created_at"
  | "updated_at"
  | "-updated_at";

export interface ProductAdminRow {
  id: string;
  name: string;
  slug: string;
  brand: string;
  brand_name: string;
  category: string;
  category_name: string;
  status: ProductStatus;
  is_featured: boolean;
  /** 0 means the product cannot be published — a blocker, not a statistic. */
  variant_count: number;
  /**
   * Media path of the primary (else first) image, or null. Hand it to
   * `AuthedImage` exactly as returned — never prefix or rewrite it.
   */
  primary_image_url: string | null;
  /** Lowest / highest price among ACTIVE variants. Both null when none is active. */
  price_min: string | null;
  price_max: string | null;
  /** Sum of `stock_cached` over ALL variants, inactive included. */
  stock_total: number;
  created_at: string;
  updated_at: string;
}

export interface ProductAdminDetail extends ProductAdminRow {
  /** Auto-copied from `category`. Display only — never offered as a field. */
  product_type: string;
  short_description: string;
  description: string;
  /** ≤ 20 entries, each ≤ 30 chars, lowercased server-side. */
  tags: string[];
  warranty_months: number | null;
  warranty_note: string;
  release_year: number | null;
  /** Set on first publish, never reset by a later archive/publish cycle. */
  published_at: string | null;
  meta_title: string;
  meta_description: string;
  /** `""` or an `https://` link, ≤ 500. The storefront decides how to embed it. */
  video_url: string;
  variants: VariantAdmin[];
  images: Image[];
  specifications: SpecificationRow[];
  attribute_links: ProductAttributeLink[];
  related: RelatedProductRef[];
}

/** A product-level facet — a non-axis attribute value attached to the product. */
export interface ProductAttributeLink {
  attribute_id: string;
  attribute_name: string;
  value_id: string;
  value: string;
}

/** `link_id` is what `DELETE /related/<link_id>/` takes — never `product_id`. */
export interface RelatedProductRef {
  link_id: string;
  product_id: string;
  name: string;
  slug: string;
  relation: RelatedRelation;
}

export interface VariantAdmin {
  id: string;
  /** The owning product — present on every `VariantAdmin`. */
  product_id: string;
  product_name: string;
  /**
   * Uppercased server-side, `^[A-Z0-9._-]+$`. Unique **case-insensitively**
   * across the shop; a collision is `VALIDATION_ERROR` under `details.sku`.
   */
  sku: string;
  name_suffix: string;
  /** Decimal string. > 0. */
  price: string;
  /** Decimal string. Must exceed `price` when set. */
  compare_at_price: string | null;
  cost_price: string | null;
  /** Derived. Starts at 0; changes only through a stock movement. */
  stock_cached: number;
  low_stock_threshold: number;
  /** Derived from `stock_cached` vs `low_stock_threshold`. Never in a form. */
  availability: Availability;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
  coordinates: VariantCoordinate[];
  created_at: string;
  updated_at: string;
}

/** Read shape. The WRITE field is `attribute_value_ids: string[]` — see the module docblock. */
export interface VariantCoordinate {
  attribute_id: string;
  attribute_name: string;
  value_id: string;
  value: string;
}

export interface Image {
  id: string;
  /** Optional variant attachment. Must belong to the same product. */
  variant: string | null;
  /**
   * Media path as the API returned it. Render through `AuthedImage` (a draft's
   * bytes need the bearer token) — never a bare `<img src>`.
   */
  url: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
}

/** `display_order` comes from array position on write — never sent as a field. */
export interface SpecificationRow {
  group: string;
  label: string;
  value: string;
  display_order: number;
}

/** What `POST …/related/` returns — NOT a `RelatedProductRef`; re-read the detail. */
export interface RelatedLink {
  id: string;
  from_product: string;
  to_product: string;
  relation: RelatedRelation;
}

// ─── Form value shapes ───────────────────────────────────────────────────────
//
// Each extends `Record<string, unknown>` — `FormWrapper`'s generic constraint,
// and the one place the repo's no-index-signature rule gives way, same as
// `taxonomy.types.ts`.

/** Everything `POST /products/` and `PATCH /products/<id>/` take — the product record itself. */
export interface ProductBasicsFormValues extends Record<string, unknown> {
  name: string;
  slug: string;
  brand: string;
  category: string;
  short_description: string;
  description: string;
  is_featured: boolean;
  release_year: number | null;
  warranty_months: number | null;
  warranty_note: string;
  tags: string[];
  meta_title: string;
  meta_description: string;
  /** `""` or an `https://` link, ≤ 500. */
  video_url: string;
}

/**
 * One variant, as `products.api.ts` takes it.
 *
 * `axisValues` is UI-only — one entry per variant-axis attribute of the
 * product's type, keyed by `attribute_id`. `products.utils.ts`'s
 * `axisValuesToIds` flattens it to the wire field at submit. An empty
 * `axisValues` (a type with no axes) is legal — that product has one variant,
 * edited in the single-variant Pricing card.
 */
export interface VariantFormValues extends Record<string, unknown> {
  sku: string;
  name_suffix: string;
  axisValues: Record<string, string>;
  /** `NumberInput` values — stringified to a decimal via `toMoneyString` at the API boundary. */
  price: number | "";
  compare_at_price: number | "";
  cost_price: number | "";
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
}

export interface SpecGroupFormValue {
  name: string;
  rows: { label: string; value: string }[];
}

export interface RelatedFormValues extends Record<string, unknown> {
  to_product: string;
  relation: RelatedRelation;
}

// ─── The one-page editor ─────────────────────────────────────────────────────
//
// `/new` and `/[id]` are one form. Its collections are **drafts**: a row the
// operator has staged, edited or struck out, which `products.save.ts` turns
// into calls on Save. `key` is the saved record's id, or a generated one for a
// row the server has not seen — so a row keeps its identity across a save.

/** A variant row in the grid. Extends the write shape with what only the page needs. */
export interface VariantDraft extends VariantFormValues {
  key: string;
  /** `null` until the first save creates it. */
  id: string | null;
  /** New rows only — recorded as an `initial` stock movement after the create. */
  opening_stock: number | "";
  /** Saved rows only, read-only: stock changes through the ledger. */
  stock_cached: number;
  /** Struck out; deleted on Save. Only a saved row is ever marked — an unsaved one is dropped. */
  removed: boolean;
}

/**
 * An image tile. A staged tile's `File` is **not** held here — form values are
 * snapshotted and compared, and a `File` survives neither. The editor context
 * keeps the files, keyed by `key`.
 */
export interface ImageDraft {
  key: string;
  id: string | null;
  /** Saved: the media path for `AuthedImage`. Staged: `""`. */
  url: string;
  /** Staged: an object URL for the local file. Saved: `""`. */
  previewUrl: string;
  fileName: string;
  /** Blank on a staged tile means "use the default" — see `defaultAltText`. */
  alt_text: string;
  is_primary: boolean;
  /** A `VariantDraft.key`. Settable only while staged — a saved image's variant is fixed. */
  variantKey: string | null;
  removed: boolean;
}

export interface RelatedDraft {
  key: string;
  link_id: string | null;
  product_id: string;
  name: string;
  relation: RelatedRelation;
  removed: boolean;
}

/** The whole page's form values. */
export interface ProductEditorValues extends ProductBasicsFormValues {
  variants: VariantDraft[];
  groups: SpecGroupFormValue[];
  /** One entry per **non-axis** attribute, keyed by `attribute_id`. */
  facetValues: Record<string, string[]>;
  images: ImageDraft[];
  related: RelatedDraft[];
}

/** The cards a save can fail on — also the anchors a blocker scrolls to. */
export type EditorSection =
  "details" | "variants" | "specifications" | "filters" | "media" | "related";

/** What the API actually receives for a variant/product-attribute write. */
export interface AttributeValueIdsPayload {
  attribute_value_ids: string[];
}
