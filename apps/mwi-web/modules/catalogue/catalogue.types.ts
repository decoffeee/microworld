/**
 * The public catalogue, from `inventory/INTEGRATION.md` §4 and §5.
 *
 * These types live in a shared `modules/catalogue` rather than inside `home`,
 * `explore`, `featured` or `product`, because all four surfaces read **one**
 * endpoint (`/inventory/public/products/`) and render **one** shape
 * (`ProductCard`). Four copies of the DTO would drift the moment the contract
 * moves, and the four surfaces differ only in which query they send.
 *
 * Only the `public/` surface is modelled. This app never sees `cost_price`,
 * `stock_cached`, or draft/archived data — `ProductDetailPublic` is documented as
 * never containing them.
 */

import type { Decimal } from "@/lib/money";

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Derived server-side from `stock_cached` vs `low_stock_threshold`, never stored.
 *
 * Note for the UI: **`?in_stock=true` matches `low_stock` too** — the filter means
 * "any active variant with stock above zero". So the control is labelled "In
 * stock", not "Available now", and a `low_stock` card appearing under it is
 * correct rather than a bug.
 */
export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/**
 * The complete `ordering` set. There is deliberately no `rating` and no
 * `popularity`: **no popularity signal exists anywhere in the API**, and the
 * rating aggregate lives on the reviews endpoint, not on a product, so it cannot
 * be sorted by. Both were removed from the storefront's sort menu and logged as
 * gaps rather than faked.
 */
export type Ordering =
  "newest" | "price_asc" | "price_desc" | "featured" | "name";

export const ORDERING_VALUES: readonly Ordering[] = [
  "newest",
  "price_asc",
  "price_desc",
  "featured",
  "name",
] as const;

/** `newest` is the server's default; sending nothing gets it. */
export const DEFAULT_ORDERING: Ordering = "newest";

export type AttributeValueType = "text" | "integer" | "decimal" | "boolean";

/** A curated cross-sell link. Only published targets ever appear. */
export type RelationKind = "accessory" | "similar";

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * One category as the navigation endpoint returns it — **flat**, with `parent`
 * carrying the structure.
 */
export interface NavCategory {
  id: string;
  name: string;
  slug: string;
  /** `null`/absent for a top-level category of the department. */
  parent?: string | null;
  display_order: number;
}

/**
 * A department and its categories.
 *
 * `categories` is the department's **flat** active-category list, not a tree —
 * the contract says so explicitly and says to rebuild the tree from `parent`.
 * `catalogue.utils.ts` → `buildCategoryTree` does that; the megamenu must never
 * assume nesting it has not built.
 */
export interface NavDepartment {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  categories: NavCategory[];
}

/** A category with its children resolved, for rendering. */
export interface CategoryNode extends NavCategory {
  children: CategoryNode[];
}

/* -------------------------------------------------------------------------- */
/* Brands                                                                     */
/* -------------------------------------------------------------------------- */

export interface BrandPublic {
  id: string;
  name: string;
  slug: string;
  /** Relative path to `/inventory/brands/<id>/logo/`, or absent. `mediaUrl()` it. */
  logo_url?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Products                                                                   */
/* -------------------------------------------------------------------------- */

export interface ProductImage {
  id: string;
  /**
   * The variant this image belongs to, or `null` for a product-level image.
   *
   * The gallery filters on this: showing every variant's photos at once means a
   * shopper looking at the 512 GB model scrolls past the 1 TB model's pictures.
   */
  variant?: string | null;
  /** Relative path to `/inventory/images/<id>/file/`. `mediaUrl()` it. */
  url: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
}

/** Just enough of an image for a card. `primary_image` is this or null. */
export interface PrimaryImage {
  url: string;
  alt_text: string;
}

/**
 * The listing shape. Every grid, rail and wishlist row in the app renders this —
 * `customers`' wishlist and recently-viewed responses embed it exactly.
 */
export interface ProductCard {
  id: string;
  name: string;
  /** How detail is addressed: `/inventory/public/products/<slug>/`. */
  slug: string;
  brand_name: string;
  category_slug: string;
  short_description: string;
  is_featured: boolean;
  /**
   * From the **default variant**, and `null` when the product has no active
   * variant.
   *
   * This is the one field on the card most likely to look like a bug: the default
   * variant's price can sit **outside** a price range the shopper just filtered
   * by, because `price_min`/`price_max` are judged against *a* variant, not the
   * default one. A product with a 50,000 and a 500,000 variant matches neither a
   * 100,000-200,000 filter nor, if it did, would it necessarily show a price
   * inside it. Surface it honestly (open question #10).
   */
  price?: Decimal | null;
  /**
   * A **static** strike-through, per variant. There is no schedule behind it, no
   * start or end date, and no promotions app — so nothing may imply a countdown
   * or a deadline over this number.
   */
  compare_at_price?: Decimal | null;
  /** The best availability across active variants, not the default variant's. */
  availability: Availability;
  primary_image?: PrimaryImage | null;
}

/** One purchasable SKU. Owns price and availability; the product does not. */
export interface VariantPublic {
  id: string;
  sku: string;
  /** e.g. `"16GB / 512GB"`. Shown next to the product name once selected. */
  name_suffix: string;
  price: Decimal;
  compare_at_price?: Decimal | null;
  availability: Availability;
  /** The picker's axes. See `VariantCoordinate`. */
  coordinates: VariantCoordinate[];
}

/**
 * One axis value of a variant — the public shape carries labels, not ids.
 *
 * `code` is the stable axis identifier (`ram`, `storage`, `colour`); `attribute` is
 * its display name; `value` is the display value. The picker groups variants by
 * `code` to discover the axes, because there is no separate "axes" endpoint.
 *
 * **Axis coverage is not enforced server-side** (`inventory` §9): a variant may
 * simply omit an axis, and duplicate combinations are the only thing rejected on
 * create. So a coordinate set may fail to resolve a unique variant, and the picker
 * has to fall back rather than crash.
 */
export interface VariantCoordinate {
  attribute: string;
  code: string;
  value: string;
}

/** A product-wide filterable fact — not a variant axis. */
export interface ProductAttribute {
  attribute: string;
  code: string;
  unit: string;
  value: string;
}

export interface SpecificationRow {
  /** Rows are grouped by this for the spec sheet's sections. */
  group: string;
  label: string;
  value: string;
  display_order: number;
}

/** A cross-sell target. Published only, and one-directional. */
export interface RelatedProduct {
  product_id: string;
  name: string;
  slug: string;
  brand_name: string;
  relation: RelationKind;
}

/**
 * The detail shape. 404s for a draft or archived product, which is a
 * `not-found.tsx`, not an error screen.
 */
export interface ProductDetailPublic extends ProductCard {
  brand: BrandPublic;
  description: string;
  tags: string[];
  warranty_months?: number | null;
  warranty_note: string;
  release_year?: number | null;
  meta_title: string;
  meta_description: string;
  variants: VariantPublic[];
  images: ProductImage[];
  specifications: SpecificationRow[];
  attributes: ProductAttribute[];
  related: RelatedProduct[];
}

/* -------------------------------------------------------------------------- */
/* Facets                                                                     */
/* -------------------------------------------------------------------------- */

export interface BrandFacet {
  id: string;
  name: string;
  slug: string;
  product_count: number;
}

/** Decimal strings, or null when the scoped result set has no priced variant. */
export interface PriceFacet {
  min?: Decimal | null;
  max?: Decimal | null;
}

export interface AttributeFacetValue {
  id: string;
  value_text: string;
  value_number?: number | null;
  product_count: number;
}

export interface AttributeFacet {
  attribute_id: string;
  name: string;
  code: string;
  value_type: AttributeValueType;
  unit: string;
  values: AttributeFacetValue[];
}

/**
 * What `meta.facets` carries when `include_facets=true`.
 *
 * **`brands` and `price` always compute. `attributes` does not.** Attribute facets
 * appear only when the listing is scoped by `?category=` to a category bound to a
 * product type — which means the most common entry point, a search, gets brand and
 * price only. That is why the filter panel needs a "choose a category to filter by
 * specs" affordance rather than rendering an empty attributes section
 * (open question #9).
 */
export interface Facets {
  brands: BrandFacet[];
  price: PriceFacet;
  attributes: AttributeFacet[];
}

/* -------------------------------------------------------------------------- */
/* The query                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Every filter the public listing accepts — the complete set, not a subset.
 *
 * What is **not** here, because the API has no param for it: colour, release year,
 * a discount/sale filter, and any numeric attribute range. `release_year` exists on
 * the product but is not filterable; `value_number` exists on an attribute value
 * but the listing takes only the `values` id-multiselect, so an "8-32 GB RAM"
 * slider is impossible today (open question #8). The storefront UI that used to
 * offer colour and release-year filters was deleted rather than left inert.
 */
export interface ProductQuery {
  /** A category **slug**, and it includes descendants. Not a UUID. */
  category?: string;
  /** Brand **slugs**. Serialised comma-separated. */
  brands?: string[];
  price_min?: Decimal;
  price_max?: Decimal;
  /**
   * Includes `low_stock`. Only ever sent as `true` — see `buildParams`: a boolean
   * param activates on `true`/`1` and **any other value, `false` included,
   * deactivates the filter** rather than inverting it.
   */
  in_stock?: boolean;
  featured?: boolean;
  /**
   * AttributeValue UUIDs. **OR within one attribute, AND across attributes** — the
   * panel has to communicate that, or the result counts read as broken.
   */
  values?: string[];
  /** Typo-tolerant across name, brand, category and tags. */
  q?: string;
  ordering?: Ordering;
  page?: number;
  page_size?: number;
  include_facets?: boolean;
}
