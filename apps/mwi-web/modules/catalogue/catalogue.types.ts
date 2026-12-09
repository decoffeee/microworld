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

import type { BsDate } from "@/lib/bs";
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
 * The complete `ordering` set (`inventory` §3).
 *
 * - `rating` puts unrated products last.
 * - `popular` is page views over the last 30 Nepal-time days.
 * - `discount` is the largest percentage off on the card's variant first.
 * - `curated` is a collection's own order. It is the server's default when
 *   `collection` is sent, and a `VALIDATION_ERROR` without it.
 */
export type Ordering =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "featured"
  | "name"
  | "rating"
  | "popular"
  | "discount"
  | "curated";

export const ORDERING_VALUES: readonly Ordering[] = [
  "newest",
  "price_asc",
  "price_desc",
  "featured",
  "name",
  "rating",
  "popular",
  "discount",
  "curated",
] as const;

/** `newest` is the server's default; sending nothing gets it. */
export const DEFAULT_ORDERING: Ordering = "newest";

export type AttributeValueType = "text" | "integer" | "decimal" | "boolean";

/** `swatch` draws an axis as colour dots from `swatch_hex`. */
export type AttributeDisplay = "text" | "swatch";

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
  /** `""` when unset. A filtered listing's header copy. */
  description?: string;
  /** The listing header image (versioned path), or null. */
  image_url?: string | null;
  meta_title?: string;
  meta_description?: string;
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
  /**
   * Relative path to `/inventory/brands/<id>/logo/?v=<version>`, or absent.
   * `mediaUrl()` it and keep the `?v=`.
   */
  logo_url?: string | null;
  description?: string;
  meta_title?: string;
  meta_description?: string;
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
 * A live, time-boxed sale price from the promotions module (`inventory` §4 Deal).
 *
 * While it is set the shopper pays `price`, the card's own `price` shows struck
 * through, and `ends_at` drives a countdown. Public responses may be up to 60
 * seconds old, so a countdown stops at `ends_at` rather than waiting for the
 * field to turn null.
 */
export interface Deal {
  /** The sale's name, e.g. `"Weekend deals"`. */
  campaign: string;
  /** The offer code, e.g. `WEEKEND-DEALS` — the WhatsApp "Offer Code" line. */
  code: string;
  price: Decimal;
  /** ISO 8601 UTC. */
  ends_at: string;
  ends_at_bs: BsDate | null;
}

/**
 * One colour dot on a card: a distinct value of a swatch-displayed variant axis.
 * `id` is the attribute value's id, which `?values=` accepts.
 */
export interface Swatch {
  id: string;
  /** The axis, e.g. `colour`. */
  code: string;
  value: string;
  /** `#RRGGBB` upper-case, or `""` when staff have not set the colour. */
  swatch_hex: string;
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
  /** The variant the card describes; null when the product has no active variant. */
  default_variant?: string | null;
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
   * A **static** strike-through, per variant, with no schedule behind it. A live
   * `deal` takes the strike-through slot instead (see `Deal`).
   */
  compare_at_price?: Decimal | null;
  /** Span every active variant. `price_asc`/`price_desc` sort by `price_min`. */
  price_min?: Decimal | null;
  price_max?: Decimal | null;
  /** The best availability across active variants, not the default variant's. */
  availability: Availability;
  primary_image?: PrimaryImage | null;
  /** One decimal place; null with no published review. */
  rating_average?: number | null;
  rating_count: number;
  /** At most 6; `[]` when the product has no swatch axis. */
  swatches: Swatch[];
  /** The live deal on the card's own variant, or null. */
  deal?: Deal | null;
}

/** One purchasable SKU. Owns price and availability; the product does not. */
export interface VariantPublic {
  id: string;
  sku: string;
  /** e.g. `"16GB / 512GB"`. Shown next to the product name once selected. */
  name_suffix: string;
  /** Exactly one per product: the variant to preselect (the card's `default_variant`). */
  is_default: boolean;
  price: Decimal;
  compare_at_price?: Decimal | null;
  /** This variant's own live deal, or null. */
  deal?: Deal | null;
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
  /** As staff entered it (`"16"`, not `"16.000"`). */
  value: string;
  /** Free-text unit (`"GB"`), or `""`. Spacing is the client's choice. */
  unit: string;
  display_as: AttributeDisplay;
  /** `#RRGGBB` on a swatch axis whose value has a colour, otherwise `""`. */
  swatch_hex: string;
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

/**
 * A cross-sell target: a full `ProductCard` plus the link's kind. Storefront
 * products only, and one-directional. `product_id` equals `id`.
 */
export interface RelatedProduct extends ProductCard {
  product_id: string;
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
  /** The product's film, or `""`. */
  video_url: string;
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
  /** A decimal string (`"16.000"`) on numeric attributes, else null. */
  value_number?: Decimal | null;
  /** `#RRGGBB`, or `""` (always `""` on a text-displayed attribute). */
  swatch_hex: string;
  product_count: number;
}

export interface AttributeFacet {
  attribute_id: string;
  name: string;
  code: string;
  value_type: AttributeValueType;
  unit: string;
  display_as: AttributeDisplay;
  values: AttributeFacetValue[];
  /** Integer and decimal attributes only: the ends of a range slider. */
  min?: Decimal | null;
  max?: Decimal | null;
}

/** Newest first; only years present. Feed to `?release_years=`, at most 10. */
export interface ReleaseYearFacet {
  year: number;
  product_count: number;
}

/**
 * What `meta.facets` carries when `include_facets=true`.
 *
 * **Disjunctive:** each group is counted under every filter except its own, so a
 * ticked brand keeps its sibling brands listed.
 *
 * `brands`, `price` and `release_years` always compute. `attributes` covers the
 * filterable attributes of the listing's one product type: the `category`'s, or
 * the type every result shares. It is empty when results span several types.
 */
export interface Facets {
  brands: BrandFacet[];
  price: PriceFacet;
  release_years: ReleaseYearFacet[];
  attributes: AttributeFacet[];
}

/* -------------------------------------------------------------------------- */
/* The query                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * The public listing's filters that this storefront sends (`inventory` §3).
 *
 * Not modelled because nothing here sends them yet: `release_year`,
 * `release_year_min` and the numeric `attr.<code>_min`/`_max` ranges.
 */
export interface ProductQuery {
  /** A category **slug**, and it includes descendants. Not a UUID. */
  category?: string;
  /** A department **slug**: every category of that department. */
  department?: string;
  /** A live content collection's slug. Its own order is the default. */
  collection?: string;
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
  /** The card's variant is discounted (`compare_at_price` above `price`) and in stock. */
  on_sale?: boolean;
  /** Any of these years, at most 10. */
  release_years?: number[];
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

/* -------------------------------------------------------------------------- */
/* Autocomplete                                                               */
/* -------------------------------------------------------------------------- */

/** One product suggestion. Link it to the product page by `slug`. */
export interface AutocompleteProduct {
  id: string;
  name: string;
  slug: string;
  category_slug: string;
  primary_image?: PrimaryImage | null;
  price?: Decimal | null;
}

/** A category or brand suggestion. Link it to the listing's `?category=` / `?brands=`. */
export interface AutocompleteLink {
  name: string;
  slug: string;
}

/** Up to 10 products and 5 each of categories and brands. */
export interface Autocomplete {
  products: AutocompleteProduct[];
  categories: AutocompleteLink[];
  brands: AutocompleteLink[];
}

/* -------------------------------------------------------------------------- */
/* Bestsellers                                                                */
/* -------------------------------------------------------------------------- */

/** `orders/public/bestsellers/`: `days` 1–90 (default 30), `limit` 1–24 (default 12). */
export interface BestsellerQuery {
  days?: number;
  limit?: number;
}
