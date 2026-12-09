# API Contract — Inventory

> Synced from: `docs/backend/inventory/` · backend version **1.16.1**
> (2026-12-09) · synced 2026-12-09 · previous pin 1.2.0
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin inventory` when the Change History moves past
> 1.16.1.

**Base path:** `/api/v1/inventory/` · **62 endpoints, of which 52 are this app's**
(staff/admin, everything not under `public/`), plus all **3 media routes** (this
app renders them as a staff session). The other 7 are the public storefront's
JSON routes and belong to `apps/mwi-web` — see
[Public storefront](#public-storefront--one-line-not-this-apps).

Phase 3 (taxonomy) and Phase 4 (products + stock).

The backend calls this app "the heart of the system", and the dependency order in
§6 is why: nothing else in the catalogue can be built before the taxonomy exists.

## What moved since 1.2.0 (staff surface only)

Read this first if you wrote code against the old pin.

| Since  | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.0  | Single-record `GET <id>/` on all six taxonomy resources. `GET variants/` (paginated, catalogue-wide) and `GET variants/<id>/`. Counts: Category `product_count`/`product_count_total`, Brand `product_count`, AttributeValue `usage_count`. VariantAdmin `product_id`/`product_name`. ProductAdminRow `primary_image_url`/`price_min`/`price_max`/`stock_total`. Admin product list `?ordering=`. Stock movements `?reason=`/`?date_from=`/`?date_to=`. **`logo: null` removes a brand logo.**                                                                                                                                                                                                                          |
| 1.4.0  | StockMovement `balance_after`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 1.5.0  | Brand `logo_url` (versioned `?v=`) — render it, not a hand-built path.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1.11.0 | Category `image`/`image_url`/`meta_title`/`meta_description` + a category image stream. Brand `meta_title`/`meta_description`. Product `video_url`. Product image `?w=320\|640\|1024` WebP copies.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 1.12.0 | SKU uniqueness is **case-insensitive**. A second variant without coordinates is `INVENTORY_VARIANT_COORDINATES_TAKEN`. Malformed `?brand=`/`?product_type=`/`?attribute=` UUIDs and non-UUID `attribute_value_ids` are `VALIDATION_ERROR`. Uploads > 40 megapixels refused.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 1.13.0 | **Boolean params strict** (`true`/`false`/`1`/`0`, else 400) and **admin `featured=false` now means "not featured"**. `status`/`ordering`/`q` validated. New refusals with existing codes — see each endpoint: category subtree moves, attribute `product_type`/`is_variant_axis` changes and value moves while in use (409 on **PATCH**), last active variant / last image of a published product (`INVENTORY_PRODUCT_PUBLISH_BLOCKED` on variant PATCH/DELETE), protected draft delete. Related `to_product` missing/non-UUID is 400 (was 404). A variant's images are deleted with it. A type-changing category move drops the product's old attribute links. Staff previews are `Cache-Control: private, no-store`. |
| 1.14.0 | Attribute `display_as` (`text`\|`swatch`), AttributeValue `swatch_hex`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Nothing on the staff surface was renamed or removed. Everything else between
1.2.0 and 1.16.1 is public-storefront or cross-module wiring.

## Deviations from the global conventions

- **Creates return 201.** Updates and the lifecycle / bulk-set actions return 200. **Deletes return 200 with an empty `data` and a confirmation `message` —
  never 204.**
- **Slugs are client-supplied, never auto-generated from the name.** A duplicate
  slug or SKU returns a plain **`VALIDATION_ERROR` (400)** from the uniqueness
  validator — _not_ a domain code.
- **Domain error statuses split cleanly:** in-use / conflict codes (`*_IN_USE`,
  `INVENTORY_STOCK_INSUFFICIENT`, `INVENTORY_VARIANT_DELETE_BLOCKED`) are
  **409**; every other `INVENTORY_*` code is **400**. A missing record is the
  generic `NOT_FOUND` (404).
- **Money is accepted as a decimal string _or_ a JSON number, and always
  serialized back as a string. Send strings** to avoid client float damage.
- **Boolean params accept exactly `true`/`1` and `false`/`0` (any case).** Any
  other value (`yes`, `on`) is **`VALIDATION_ERROR` (400)** under that key.
  **On the admin lists `false` filters to the negative** (`?featured=false` =
  not featured, `?active=false` = inactive variants) — so a tri-state control is
  now wireable here. (On the _public_ listing `false` still means "no filter".)
- **A malformed admin filter is a 400, not ignored:** unknown
  `ordering`/`status`/`reason`/`product_status`, a non-boolean flag, a NUL
  character in `q`, an unparseable or inverted date, a malformed UUID in
  `?brand=`/`?product_type=`/`?attribute=`. Per-field messages in `details`.
- Admin endpoints use the project default throttle (1000/hour authenticated).
  Admin responses never carry a public cache header.

### Pagination — five admin-relevant endpoints paginate

| Paginated                                       | Not paginated              |
| ----------------------------------------------- | -------------------------- |
| admin product list                              | **all six taxonomy lists** |
| **admin variant list** (product name, then SKU) | product detail sub-lists   |
| stock movement list (newest first)              |                            |
| low-stock list (lowest stock first)             |                            |
| _(public product listing — mwi-web)_            |                            |

INTEGRATION §3 still says "exactly four endpoints paginate"; §7 and API.md §9.0
both say the variant list is paginated. Treat it as paginated (Gap 8).

> **An out-of-range `?page=` returns the generic `NOT_FOUND` (404), not an empty
> page.** §9, explicit — it is DRF paginator behaviour. `DataTableShell` must
> treat that 404 as _"this page is empty"_ and fall back to page 1, **not** as an
> error state. A stale bookmark or a deletion that shortened the list is the
> common way to hit it, and an error screen there looks like a broken app.
>
> **Caveat (API.md §7.1, not in INTEGRATION):** an unknown `?category=<uuid>` on
> the admin product list is **also `NOT_FOUND` (404)**. On page 1 it surfaces as
> an error; on page > 1 `isPageOutOfRange` will swallow it as an empty page.
> Only a stale category filter produces it (Gap 9).

### The eight superadmin-only deletes

`department` · `category` · `brand` · `product_type` · `attribute` ·
`attribute_value` · `product` · `variant`.

An admin session gets **`PERMISSION_DENIED` (403)** and, per §3, _"should not be
shown the control at all"_. Read the set from `requires_superadmin` in
`registry_export.json` — **never hardcode it** (`lib/superadmin.ts`). Unchanged
since 1.2.0; the new read endpoints are open to both tiers.

**Image delete and related-product unlink stay available to an admin.** Those
two are the exceptions, and forgetting them would hide controls an admin needs.

## Models

```ts
// ─── Taxonomy ────────────────────────────────────────────────────────────────

export interface Department {
  id: string;
  name: string;
  /** Client-supplied. Never generated from `name`. */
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
  /** null on a root. */
  parent: string | null;
  /**
   * null on a **structural** parent. Only a category WITH a product_type — a
   * "leaf" — can hold products. This one field is the most consequential thing
   * on the tree screen.
   */
  product_type: string | null;
  name: string;
  slug: string;
  description: string;
  /**
   * Upload field. On read a bare storage path — NOT renderable. Render
   * `image_url`. Sending `image: null` on update removes it.
   */
  image: string | null;
  /** Versioned relative streaming path, or null. Prefix the API origin. */
  image_url: string | null;
  /** ≤ 70. */
  meta_title: string;
  /** ≤ 160. */
  meta_description: string;
  display_order: number;
  is_active: boolean;
  /** Products placed directly here, any status. Read-only. */
  product_count: number;
  /**
   * This category + every descendant, any status. Equals `meta.count` of
   * `GET products/?category=<id>`. Read-only.
   */
  product_count_total: number;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  /**
   * Upload field. On read a bare storage path (server-generated
   * `<uuid>.<ext>`) — unusable in an <img src>. Render `logo_url`.
   * Sending `logo: null` on update REMOVES the logo (and purges the file).
   */
  logo: string | null;
  /** `/api/v1/inventory/brands/<id>/logo/?v=<version>`, or null. Keep `?v=`. */
  logo_url: string | null;
  description: string;
  /** ≤ 70. */
  meta_title: string;
  /** ≤ 160. */
  meta_description: string;
  is_active: boolean;
  /** Products of this brand, any status. Read-only. */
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
  /** Immutable while any product or variant uses one of its values (409). */
  product_type: string;
  name: string;
  /** ASCII snake_case, unique per product type. */
  code: string;
  /** Immutable once any AttributeValue exists. */
  value_type: AttributeValueType;
  unit: string;
  is_filterable: boolean;
  /** Immutable while any product or variant uses one of its values (409). */
  is_variant_axis: boolean;
  /** Default `text`. `swatch` = draw values as colour dots from `swatch_hex`. */
  display_as: AttributeDisplayAs;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface AttributeValue {
  id: string;
  /** Changing it ("moving" the value) is refused while it is in use (409). */
  attribute: string;
  value_text: string;
  /**
   * Server-derived from value_text for integer/decimal attributes. READ-ONLY —
   * never send it. Serialized as a decimal string ("16.000").
   */
  value_number: string | null;
  /** `#RRGGBB`, uppercase, or `""` when unset. Never null. */
  swatch_hex: string;
  display_order: number;
  /** Products (any status) using it, product-level or via any variant. Read-only. */
  usage_count: number;
  created_at: string;
  updated_at: string;
}

// ─── Products ────────────────────────────────────────────────────────────────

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
  variant_count: number;
  /** Relative path of the primary (else first) image, or null. */
  primary_image_url: string | null;
  /** Lowest / highest price among ACTIVE variants. Both null when none active. */
  price_min: string | null;
  price_max: string | null;
  /** Sum of stock_cached over ALL variants, inactive included. */
  stock_total: number;
  created_at: string;
  updated_at: string;
}

export interface ProductAdminDetail extends ProductAdminRow {
  /** Auto-copied from the category. Display it; never let it be set. */
  product_type: string;
  short_description: string;
  description: string;
  tags: string[];
  warranty_months: number | null;
  warranty_note: string;
  release_year: number | null;
  /** Set on first publish and never reset afterwards. */
  published_at: string | null;
  meta_title: string;
  meta_description: string;
  /** `""` or an `https://` link, ≤ 500. The storefront decides how to embed. */
  video_url: string;
  variants: VariantAdmin[];
  images: Image[];
  specifications: SpecificationRow[];
  attribute_links: ProductAttributeLink[];
  related: RelatedProductRef[];
}

export interface ProductAttributeLink {
  attribute_id: string;
  attribute_name: string;
  value_id: string;
  value: string;
}

/** `link_id` is what DELETE /related/<link_id>/ takes — not `product_id`. */
export interface RelatedProductRef {
  link_id: string;
  product_id: string;
  name: string;
  slug: string;
  relation: RelatedRelation;
}

export interface VariantAdmin {
  id: string;
  /** The owning product — present on every VariantAdmin (list, read, low-stock, writes). */
  product_id: string;
  product_name: string;
  /** Uppercased server-side; `^[A-Z0-9._-]+$`; unique case-insensitively. */
  sku: string;
  name_suffix: string;
  /** Decimal string. > 0. */
  price: string;
  /** Decimal string. Must exceed `price` when set. */
  compare_at_price: string | null;
  cost_price: string | null;
  /** Derived. Starts at 0 and only ever changes through a stock movement. */
  stock_cached: number;
  low_stock_threshold: number;
  /** Derived from stock_cached vs low_stock_threshold. Never stored, never sent. */
  availability: Availability;
  is_default: boolean;
  is_active: boolean;
  barcode: string;
  weight_grams: number | null;
  coordinates: VariantCoordinate[];
  created_at: string;
  updated_at: string;
}

/** Read shape. The WRITE field is `attribute_value_ids: string[]` — see below. */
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
  /** Relative streaming path — origin-less. Prefix the API origin. */
  url: string;
  alt_text: string;
  display_order: number;
  is_primary: boolean;
}

/** `display_order` comes from array position on write — do not send it. */
export interface SpecificationRow {
  group: string;
  label: string;
  value: string;
  display_order: number;
}

/** What POST /products/<id>/related/ returns — NOT a RelatedProductRef. */
export interface RelatedLink {
  id: string;
  from_product: string;
  to_product: string;
  relation: RelatedRelation;
}

// ─── Stock ───────────────────────────────────────────────────────────────────

export interface StockMovement {
  id: string;
  /** SIGNED. Negative on a correction or damage. Never 0. */
  quantity: number;
  /** Stock on hand right after this row. Correct on any page, under any filter. */
  balance_after: number;
  reason: StockReason;
  reference: string;
  note: string;
  /** null on an order-driven (system) row. Render "System", never blank. */
  created_by_username: string | null;
  created_at: string;
}
```

## Enums

```ts
export type ProductStatus = "draft" | "published" | "archived";
export type AttributeValueType = "text" | "integer" | "decimal" | "boolean";
export type AttributeDisplayAs = "text" | "swatch";
export type RelatedRelation = "accessory" | "similar";
/** Derived, read-only. */
export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/**
 * Six values, but the HTTP API accepts only four.
 * `sale` and `cancellation_return` are order-driven and REJECTED here —
 * never offer them in the movement form. All six are valid as a `?reason=`
 * FILTER on the ledger.
 */
export type StockReason =
  | "initial"
  | "goods_received"
  | "correction"
  | "damage"
  // order-driven only; read on the ledger, never written
  | "sale"
  | "cancellation_return";

/** Admin product list `?ordering=`. Default `-created_at`; ties break on `id`. */
export type ProductAdminOrdering =
  | "name"
  | "-name"
  | "created_at"
  | "-created_at"
  | "updated_at"
  | "-updated_at";
```

## Endpoints

### The six taxonomy resources

`departments/` · `categories/` · `brands/` · `product-types/` · `attributes/` ·
`attribute-values/`

Each has five methods — `GET` (list), `POST`, **`GET /<id>/`** (since 1.3.0),
`PATCH /<id>/`, `DELETE /<id>/` (**superadmin**). The single-record GET returns
the same shape, **counts included**, as a list row; create and update responses
carry the counts too. Every list is unpaginated, so `ModalTableShell` is still
the right shell for the flat tabs — the new GET is for deep links and for
refreshing one row's counts, not a reason to change shells.

**All lists return active _and_ inactive rows.** `is_active` is a field to render
and filter on client-side, not a server filter.

| Resource            | Writable fields                                                                                                                                                    | Filters                | Delete conflict                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | -------------------------------------- |
| `departments/`      | `name`, `slug`, `description`, `display_order`, `is_active`                                                                                                        | —                      | `INVENTORY_DEPARTMENT_IN_USE` 409      |
| `categories/`       | `department`, `parent`, `product_type`, `name`, `slug`, `description`, `image` (file), `meta_title` (≤70), `meta_description` (≤160), `display_order`, `is_active` | —                      | `INVENTORY_CATEGORY_IN_USE` 409        |
| `brands/`           | `name`, `slug`, `logo` (file), `description`, `meta_title` (≤70), `meta_description` (≤160), `is_active`                                                           | —                      | `INVENTORY_BRAND_IN_USE` 409           |
| `product-types/`    | `name`, `description`                                                                                                                                              | —                      | `INVENTORY_PRODUCT_TYPE_IN_USE` 409    |
| `attributes/`       | `product_type`, `name`, `code`, `value_type`, `unit`, `is_filterable`, `is_variant_axis`, `display_as`, `display_order`                                            | `?product_type=<uuid>` | `INVENTORY_ATTRIBUTE_IN_USE` 409       |
| `attribute-values/` | `attribute`, `value_text`, `swatch_hex`, `display_order`                                                                                                           | `?attribute=<uuid>`    | `INVENTORY_ATTRIBUTE_VALUE_IN_USE` 409 |

**Every `*_IN_USE` is a 409 and names what still references the row.** Render it
as a blocking dialog, not a toast — the operator has to go and detach something.
**Two of them now also fire on `PATCH`** (attributes, attribute values — below),
so the handler cannot live only on the delete path.

The counts (`product_count`, `product_count_total`, `usage_count`) are the cheap
way to warn before a delete or a lock: a non-zero count predicts the 409.

#### The category tree

`GET /categories/` returns **the full tree, flat**, active and inactive. Rebuild
from `parent`. The rules:

- **Depth ≤ 3**, no cycles, no self-parent. **A move counts the whole subtree**:
  a category with children cannot go under a second-level category.
- **A child's `department` must equal its parent's.** Department is inherited
  down, not chosen freely. **A category with children cannot change
  `department`** — move its children first.
- **Only a category with a `product_type` can hold products.** One with
  `product_type: null` is _structural_ — and a structural category **silently**
  cannot hold products, which is why distinguishing the two visually is the most
  consequential thing on the screen.
- **`product_type` locks once products exist in the category** →
  `INVENTORY_CATEGORY_TYPE_LOCKED` (400). `product_count` tells you in advance.

`INVENTORY_CATEGORY_TREE_INVALID` (400) covers department mismatch, depth > 3
(including the moved subtree), a department change on a category with children,
cycle, and self-parent — five causes, one code, so the inline message has to say
which from what the form knows. **A drag-to-reorder can now hit it** when the
dragged node has children.

**Category image** (new): `image` is a file (JPEG/PNG/WEBP, **≤ 5 MB**, ≤ 40
megapixels, content-validated), sent multipart; `image: null` removes it. It is
the storefront's listing-header image; together with `description`,
`meta_title`, `meta_description` it is the category's landing content. Render
`image_url`.

#### Attributes — the decision that shapes the storefront

`is_variant_axis` versus `is_filterable` is the field pair a new operator gets
wrong, and **getting it wrong is only discoverable on the storefront**:

- **axis** → the value becomes a variant coordinate and drives the variant
  picker.
- **filterable** → the value becomes a storefront facet.

`value_type` is **immutable once any value exists** →
`INVENTORY_ATTRIBUTE_TYPE_LOCKED` (400). **`product_type` and `is_variant_axis`
are immutable while any product or variant uses one of its values** →
`INVENTORY_ATTRIBUTE_IN_USE` (**409**, on PATCH). Disable those controls when any
of the attribute's values has `usage_count > 0`. `code` is ASCII snake_case and
unique per product type.

**`display_as`** (`text` default | `swatch`) — may change at any time; the
storefront follows within its one-minute cache. `swatch` is accepted on any
attribute, but cards and the variant picker draw swatches **only for a variant
axis**; facets draw dots for any filterable attribute. Anything else is
`VALIDATION_ERROR` (key `display_as`). Practical rule for the form: offer
`swatch` with a hint that it only shows on cards/picker when the attribute is an
axis — a colour modelled as a product-level value never gets dots.

#### Attribute values

`value_number` is **server-derived and read-only** — never send it.
`INVENTORY_ATTRIBUTE_VALUE_INVALID` (400) fires when `value_text` does not parse
as the attribute's `value_type`, **or is not `true`/`false` for a boolean**.

**Moving a value** (changing `attribute`) re-validates it against the new
attribute and is refused while in use → `INVENTORY_ATTRIBUTE_VALUE_IN_USE`
(**409**, on PATCH).

**`swatch_hex`** (optional): exactly `#` + six hex digits, either case, stored
uppercase; **`""` clears it**; `null`, `#FFF` and `rgb()` are refused
(`VALIDATION_ERROR`, key `swatch_hex`). Shown on the storefront only when the
attribute's `display_as` is `swatch`, so the colour field belongs on a swatch
attribute's value form only.

#### Brand logos

`logo` is a **file** (JPEG/PNG/WEBP, **≤ 2 MB**, ≤ 40 megapixels,
content-validated by decoding — never by extension), sent multipart. Note the
limit: **2 MB for a logo, 5 MB for a product or category image.** A rejected
file is a plain `VALIDATION_ERROR` (400). Uploads are re-encoded without
metadata and stored under a generated name.

**`logo: null` on update removes the logo** and purges the file after commit
(changed in 1.3.0 — there was no way to clear one at 1.2.0). Replacing a logo
purges the old file; deleting the brand purges it too.

Render **`logo_url`** (versioned with `?v=`, changes on every save), never a
hand-built `/inventory/brands/<id>/logo/` — the bare path is served with a
one-day public cache, so a replaced logo would show stale for up to 24 hours.
Deactivating a brand **404s its logo endpoint** — an inactive brand's row must
not show a broken image (but see Gap 7 on staff preview).

### Products (admin)

| Endpoint                            | Method | Permission key              | Returns                                |
| ----------------------------------- | ------ | --------------------------- | -------------------------------------- |
| `/inventory/products/`              | GET    | `inventory.product.list`    | paginated `ProductAdminRow[]`          |
| `/inventory/products/`              | POST   | `inventory.product.create`  | **201** `ProductAdminDetail` (a draft) |
| `/inventory/products/<id>/`         | GET    | `inventory.product.read`    | `ProductAdminDetail`                   |
| `/inventory/products/<id>/`         | PATCH  | `inventory.product.update`  | `ProductAdminDetail`                   |
| `/inventory/products/<id>/`         | DELETE | `inventory.product.delete`  | **SA** · message-only                  |
| `/inventory/products/<id>/publish/` | POST   | `inventory.product.publish` | `ProductAdminDetail`                   |
| `/inventory/products/<id>/archive/` | POST   | `inventory.product.archive` | `ProductAdminDetail`                   |

**List filters:** `?status=` (`draft`/`published`/`archived`; unknown → 400),
`?category=<uuid>` (**includes descendants**; unknown → **404**, see Pagination
caveat), `?brand=<uuid>` (malformed → 400), `?q=` (name **or variant SKU**
substring; no NUL), `?featured=` (`true`/`false` — **`false` = not featured**).
**`?ordering=`** `name` | `-name` | `created_at` | `-created_at` (default) |
`updated_at` | `-updated_at`; ties break on `id`, so pages are stable.

The row now carries enough for a rich table without a detail read:
`primary_image_url` (thumbnail — request `?w=320`), `price_min`/`price_max`
(active variants; null = none active), `stock_total` (all variants).
**Sales figures are not here** — units sold / revenue come from the orders
report endpoints (`/orders/admin/reports/products/…`).

**Writable on create/update:** `name`, `slug`, `brand`, `category`,
`short_description`, `description`, `tags` (**≤ 20 strings, each ≤ 30 chars,
lowercased**), `warranty_months`, `warranty_note`, `release_year`
(**1990–2100**), `is_featured`, `meta_title`, `meta_description`, **`video_url`**
(`""` or an `https://` link, ≤ 500).

- **`status` is not writable here** — use publish / archive.
- **`product_type` is auto-copied from the category.** Display it; never offer
  it.
- **The category picker must offer leaves only.**
  `INVENTORY_PRODUCT_CATEGORY_INVALID` (400) fires for a structural category
  _and_ for a type-incompatible move.
- **A category move re-copies `product_type` and is refused while variants carry
  coordinates of the old type.** So changing a product's category is not a
  Basics-tab edit in isolation — it can be blocked by the Variants tab, and the
  error has to deep-link there.
- **A move that does change the type deletes the product's attribute links of
  the old type** (1.13.0). The response detail reflects it; the Attributes tab
  must re-read and the operator re-set the new type's values. Warn before
  saving a type-changing move.

**Delete is narrow.** `INVENTORY_PRODUCT_DELETE_BLOCKED` (400) unless the product
is `draft`, **never published**, has **no stock movements anywhere on its
variants**, **and no review or order line references it** (1.13.0). A draft
delete also removes the product's image files from storage. So the delete
control is not merely superadmin-gated — it is unavailable on almost every
product that matters, and the confirm has to say why when it fails.

#### Publish

Requires **≥ 1 active variant AND ≥ 1 image**.
`INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) — **the message lists every blocker**,
so render it as a blocking dialog that names the missing pieces and deep-links to
the offending tab.

`INVENTORY_PRODUCT_STATUS_INVALID` (400) — publishing an already-published
product, or archiving one that is not published.

**Publishing makes the product appear on every public surface at once**
(provided its brand, category **and department** are active); the confirm should
say so. First publish sets `published_at`, which is never reset — so archiving
and re-publishing does not make a product look new.

**The rule now holds after publishing too** (1.13.0): a published product cannot
lose its last active variant or its last image, by delete or deactivation —
`INVENTORY_PRODUCT_PUBLISH_BLOCKED` on the variant and image endpoints. The fix
offered to the operator is always "archive the product first".

### Specifications — `PUT /products/<id>/specifications/`

**Replaces the sheet wholesale.** Sends a **bare JSON array** of
`{ group (≤100), label (≤150), value (≤500) }` — **plain text only**, and
`display_order` comes from **array position**, so do not send it.
**Returns `ProductAdminDetail`** — not the spec rows.

`INVENTORY_PRODUCT_SPEC_DUPLICATE` (400) — the payload repeats a `group`+`label`
pair. The repeatable-group editor must catch it, ideally before submit.

### Product attribute links — `PUT /products/<id>/attributes/`

**Replaces wholesale.** Sends **`{ attribute_value_ids: string[] }`** — an array
of UUIDs, not objects. **Returns `ProductAdminDetail`** — not the link list.

Every element must be a UUID string (else `VALIDATION_ERROR`), exist, belong to
the product's type, and **not be a variant-axis attribute**.
`INVENTORY_VARIANT_COORDINATES_INVALID` (400) is the code for the last two, and
its message means _"you sent an axis value here; set it on a variant instead"_ —
deep-link to the Variants tab. The values immediately drive public facets.

### Related products

| Endpoint                  | Method | Send                                         | Returns         | Available to             |
| ------------------------- | ------ | -------------------------------------------- | --------------- | ------------------------ |
| `/products/<id>/related/` | POST   | `to_product`, `relation` (default `similar`) | **RelatedLink** | admin                    |
| `/related/<link_id>/`     | DELETE | —                                            | message-only    | **admin** (not SA-gated) |

The POST returns the **link row** (`{ id, from_product, to_product, relation }`),
not a `RelatedProductRef` — re-read the detail for the display shape. The delete
takes the **link's** id, from `related[].link_id` on the admin detail — not the
product's id.

Errors: `INVENTORY_RELATED_SELF_LINK` (400), `INVENTORY_RELATED_DUPLICATE` (400),
**`VALIDATION_ERROR` (400) when `to_product` is missing or not a UUID, or
`relation` is not `accessory`/`similar`** (was 404 at 1.2.0), and `NOT_FOUND`
(404) only for a well-formed `to_product` that does not exist. The link is
**one-directional**: only the `from` side shows it, and only while the target is
on the storefront.

### Variants

| Endpoint                   | Method | Permission key                      | Returns                        |
| -------------------------- | ------ | ----------------------------------- | ------------------------------ |
| `/variants/`               | GET    | `inventory.variant.list`            | **paginated** `VariantAdmin[]` |
| `/variants/<id>/`          | GET    | `inventory.variant.read`            | `VariantAdmin`                 |
| `/products/<id>/variants/` | POST   | `inventory.variant.create`          | **201** `VariantAdmin`         |
| `/variants/<id>/`          | PATCH  | `inventory.variant.update`          | `VariantAdmin`                 |
| `/variants/<id>/`          | DELETE | `inventory.variant.delete` · **SA** | message-only                   |

**Catalogue-wide list (new)** — the SKU picker for order lines, stock pickers
and an offers screen. Filters: `?q=` (SKU **or** product-name substring; no NUL),
`?active=` (`true`/`false`), `?product_status=` (`draft`/`published`/`archived`),
`?on_offer=` (`true` = has a `compare_at_price`). Ordered by product name, then
SKU; no `ordering` param. **There is no `?product=` filter** — a product's own
variants come from its detail.

**Single read (new)** — `GET /variants/<id>/` is the deep-link source for a
variant-scoped screen (the stock ledger header). Every `VariantAdmin` now carries
`product_id`/`product_name`.

**Writable:** `sku`, `name_suffix`, `price` (> 0), `compare_at_price` (**must
exceed `price`** when set), `cost_price`, `low_stock_threshold`, `is_default`,
`is_active`, `barcode`, `weight_grams`, and —

> **`attribute_value_ids`, not `coordinates`.** The write field is a flat array
> of AttributeValue UUIDs; `coordinates` is the _read_ shape. On update, sending
> it **replaces the whole set**; omitting it leaves them untouched. The plan
> calls this field `coordinates`; that name would 400.

**SKU:** uppercased on parse, format `^[A-Z0-9._-]+$` (API.md §9.1), and **unique
whatever case you send** (`mba-m3` is taken when `MBA-M3` exists) — a taken SKU
is `VALIDATION_ERROR` under `details.sku`, also when a concurrent request took it
a moment earlier.

Coordinate rules: values must be **variant-axis** attributes of the product's
type, **one value per axis**, and the combination must be **unique within the
product** — **the empty combination included**: a product can hold only one
variant without `attribute_value_ids`.

`stock_cached` and `availability` are **derived and read-only** — never in the
form. `stock_cached` starts at 0 and changes **only** through a stock movement.

**Default flag:** the first variant is forced `is_default = true`; setting
`is_default` later demotes the previous default. **Deactivating the default (or
creating an inactive default) moves the flag to the oldest active variant;
deleting the default moves it to the oldest remaining, active first.** So after
any active/delete change, re-read the grid rather than assuming which row is
default.

Deactivating (`is_active: false`) removes a variant from the storefront
**without deleting its history** — which is the move to offer when a delete is
blocked. **Except on a published product's last active variant**, which is
refused (`INVENTORY_PRODUCT_PUBLISH_BLOCKED`) — then the offer is "archive the
product first".

**Deleting a variant deletes its bound images and their files** (1.13.0); the
primary moves to the lowest-ordered survivor. The delete confirm must say how
many images go with it, and the Images tab must be invalidated.

> ### ⚠ Axis coverage is not enforced server-side — the client must validate it
>
> §9, verbatim: _"a variant may omit an axis (its `coordinates_key` simply
> reflects the values given); duplicate combinations are what is rejected, the
> empty one included. Complete coordinates are a client-side authoring concern
> for now."_
>
> A variant silently missing an axis breaks the storefront's variant picker, and
> nothing on the admin side will ever tell you. **This is the single most
> important client-side guard in the whole build** (open question 4).

Errors: `INVENTORY_VARIANT_COORDINATES_INVALID` (400 — non-axis attribute, wrong
type, or a duplicated axis), `INVENTORY_VARIANT_COORDINATES_TAKEN` (400 — another
variant has that combination, **including a second coordinate-less variant**),
`INVENTORY_VARIANT_DELETE_BLOCKED` (**409** — stock history or a protected
reference; _deactivate instead_), **`INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400 —
PATCH `is_active=false` or DELETE on a published product's last active variant,
or DELETE of a variant whose bound images are the product's last)**, and a taken
`sku` as a plain `VALIDATION_ERROR` (400). List: `VALIDATION_ERROR` for a
non-boolean flag, unknown `product_status`, NUL in `q`.

### Product images

| Endpoint                 | Method           | Permission key           | Available to             |
| ------------------------ | ---------------- | ------------------------ | ------------------------ |
| `/products/<id>/images/` | POST (multipart) | `inventory.image.create` | admin                    |
| `/images/<id>/`          | PATCH            | `inventory.image.update` | admin                    |
| `/images/<id>/`          | DELETE           | `inventory.image.delete` | **admin** (not SA-gated) |

**Upload:** `image` (JPEG/PNG/WEBP, **≤ 5 MB**, **≤ 40 megapixels**,
content-validated by decoding), **`alt_text` (required)**, `variant?`,
`display_order`, `is_primary`. The stored file is re-encoded without metadata
(GPS/camera EXIF, XMP, comments) and with EXIF orientation applied to the pixels
— so the preview is upright and what the storefront will show.

**Update is metadata only — `alt_text`, `display_order`, `is_primary`. The file
itself is immutable: delete and re-upload to replace it.** So there is no
"replace image" control, only remove-then-add.

Behaviours: the **first image is forced `is_primary`**; a new primary demotes the
old; **deleting the primary auto-promotes the lowest-ordered survivor**; a delete
removes the stored bytes (and WebP copies) after commit.

Errors: `INVENTORY_IMAGE_VARIANT_MISMATCH` (400 — the variant belongs to another
product), `VALIDATION_ERROR` (400 — oversize, too many megapixels, undecodable,
unsupported format) and — reusing the publish code —
**`INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) when deleting a published product's
last image.** That second one is easy to misread as a publish failure; the
message on the Images tab has to explain that the product would stop being
publishable.

### Stock

| Endpoint                          | Method | Permission key                    | Returns                                            |
| --------------------------------- | ------ | --------------------------------- | -------------------------------------------------- |
| `/variants/<id>/stock-movements/` | GET    | `inventory.stock_movement.list`   | paginated, **newest first**                        |
| `/variants/<id>/stock-movements/` | POST   | `inventory.stock_movement.create` | **201** `StockMovement`                            |
| `/variants/low-stock/`            | GET    | `inventory.variant.low_stock`     | paginated `VariantAdmin[]`, **lowest stock first** |

**Ledger filters (new):** `?reason=` (any one of the **six** reasons — filtering
on `sale` is valid even though writing it is not), `?date_from=` / `?date_to=`
(`YYYY-MM-DD`, **inclusive, read as Nepal-time days**). Unknown reason, bad date,
or `date_to` before `date_from` → `VALIDATION_ERROR`. Still no `ordering` param.

**`balance_after`** (new) is the stock on hand right after each row, correct on
any page and under any filter — render it as a balance column; **never compute
a running balance client-side**.

**Send:** `quantity` (signed int, **≠ 0**), `reason`
(`initial`|`goods_received`|`correction`|`damage` — **`sale` and
`cancellation_return` are rejected**), `reference`, `note`.

- **Append-only by design.** No update, no delete. A correction is a new
  `correction` row.
- `quantity` is **signed**, and `correction` / `damage` take negatives. Make the
  sign explicit in the control rather than a typing accident.
- The variant's `stock_cached` updates **in the same transaction** (row-locked,
  oversell-guarded), so availability changes everywhere at once.
- **Staff writes emit an audit event; order-driven system writes do not.**

> **Low-stock covers only active variants of _published_ products** at/below
> their threshold. So a draft product's depleted variant never appears in the
> queue. The screen should say what it covers, or an operator will trust it as
> the whole picture. Rows carry `product_id`/`product_name`.

Errors: `INVENTORY_STOCK_QUANTITY_INVALID` (400 — quantity is 0),
`INVENTORY_STOCK_INSUFFICIENT` (**409** — would take stock below zero; the
message states on-hand versus requested), `VALIDATION_ERROR` (400 — a reserved
or unknown `reason`).

### Media routes — rendered, not fetched

| Route                                   | Notes                                                    |
| --------------------------------------- | -------------------------------------------------------- |
| `GET /inventory/images/<id>/file/`      | Product image bytes. Optional `?w=320\|640\|1024` (WebP) |
| `GET /inventory/brands/<id>/logo/`      | Brand logo bytes. Use `logo_url` (has `?v=`)             |
| `GET /inventory/categories/<id>/image/` | Category header image bytes (new). Use `image_url`       |

All three return **raw bytes** — **not** the JSON envelope — with
`Cache-Control: public, max-age=86400`, or **`private, no-store`** for a staff
preview of something the storefront does not show. Throttle `storefront_media`
(600/min/IP), which replaces the anonymous default. Every `url` / `logo_url` /
`image_url` / `primary_image_url` in a JSON response is a **relative,
origin-less path**; prefix the API origin.

- **Staff preview.** An `is_staff` **Bearer token** may fetch draft and archived
  products' image bytes, and an inactive category's image. That is what makes
  editor preview work — **but a plain `<img src>` cannot send a Bearer header**,
  so a draft's gallery rendered that way will 404. The editor must fetch the
  bytes with the token (blob URL) or the backend must offer another mechanism
  (Gap 6). Publicly those 404, indistinguishable from absent. Any non-staff
  token is ignored, not refused.
- **Product images take `?w=320|640|1024`** → a WebP copy that wide
  (`Content-Type: image/webp`), or the original when it is not wider. Any other
  `w` is a 400 **with a JSON envelope**. Use `?w=320` for table thumbnails and
  grids; keep the bare URL for a zoom/preview.
- A 404 covers unknown id, a product the storefront does not show (published
  _and_ under an active brand, category and department), an inactive brand or
  category, **and** a missing logo/image.
- Media stored before 2026-09-27 keep their original metadata and names until
  replaced.

### Public storefront — one line, not this app's

Ten `PUBLIC` routes under `/inventory/public/` (navigation, brands, brand by
slug, product listing with facets/collections, product detail, view beacon,
autocomplete) plus the three media routes above; anonymous, per-IP throttled, a
sent token is ignored — owned by `apps/mwi-web`, see its own digest.

## Error codes

| Code                                    | HTTP | Where                                                                                                                                                                                      |
| --------------------------------------- | ---: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `INVENTORY_DEPARTMENT_IN_USE`           |  409 | department delete                                                                                                                                                                          |
| `INVENTORY_CATEGORY_IN_USE`             |  409 | category delete (children or products)                                                                                                                                                     |
| `INVENTORY_CATEGORY_TREE_INVALID`       |  400 | category write — dept mismatch, depth > 3 (incl. moved subtree), dept change with children, cycle, self-parent                                                                             |
| `INVENTORY_CATEGORY_TYPE_LOCKED`        |  400 | `product_type` change while products exist                                                                                                                                                 |
| `INVENTORY_BRAND_IN_USE`                |  409 | brand delete                                                                                                                                                                               |
| `INVENTORY_PRODUCT_TYPE_IN_USE`         |  409 | product-type delete (category, attribute or product)                                                                                                                                       |
| `INVENTORY_ATTRIBUTE_IN_USE`            |  409 | attribute delete — **and PATCH of `product_type`/`is_variant_axis` while in use**                                                                                                          |
| `INVENTORY_ATTRIBUTE_TYPE_LOCKED`       |  400 | `value_type` change after values exist                                                                                                                                                     |
| `INVENTORY_ATTRIBUTE_VALUE_IN_USE`      |  409 | attribute-value delete — **and PATCH moving it to another attribute while in use**                                                                                                         |
| `INVENTORY_ATTRIBUTE_VALUE_INVALID`     |  400 | `value_text` does not parse as the (new) attribute's type                                                                                                                                  |
| `INVENTORY_PRODUCT_CATEGORY_INVALID`    |  400 | non-leaf category, or an incompatible move                                                                                                                                                 |
| `INVENTORY_PRODUCT_DELETE_BLOCKED`      |  400 | not a never-published, movement-free draft — **or referenced by a review/order line**                                                                                                      |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED`     |  400 | publish without a variant/image — **and** deleting a published product's last image — **and** deactivating/deleting its last active variant, or deleting a variant holding its last images |
| `INVENTORY_PRODUCT_STATUS_INVALID`      |  400 | publish/archive from the wrong status                                                                                                                                                      |
| `INVENTORY_PRODUCT_SPEC_DUPLICATE`      |  400 | repeated `group`+`label`                                                                                                                                                                   |
| `INVENTORY_RELATED_SELF_LINK`           |  400 |                                                                                                                                                                                            |
| `INVENTORY_RELATED_DUPLICATE`           |  400 |                                                                                                                                                                                            |
| `INVENTORY_IMAGE_VARIANT_MISMATCH`      |  400 |                                                                                                                                                                                            |
| `INVENTORY_VARIANT_COORDINATES_INVALID` |  400 | non-axis value, wrong type, duplicated axis — **and** an axis value sent to `PUT …/attributes/`                                                                                            |
| `INVENTORY_VARIANT_COORDINATES_TAKEN`   |  400 | combination taken — **including a second variant with no coordinates**                                                                                                                     |
| `INVENTORY_VARIANT_DELETE_BLOCKED`      |  409 | stock history / protected reference — deactivate instead                                                                                                                                   |
| `INVENTORY_STOCK_QUANTITY_INVALID`      |  400 | quantity is 0                                                                                                                                                                              |
| `INVENTORY_STOCK_INSUFFICIENT`          |  409 | would go below zero                                                                                                                                                                        |
| `PERMISSION_DENIED`                     |  403 | an admin on one of the eight deletes                                                                                                                                                       |
| `NOT_FOUND`                             |  404 | a missing record — **an out-of-range `?page=`** — an unknown admin `?category=` — a well-formed but missing related `to_product`                                                           |
| `VALIDATION_ERROR`                      |  400 | duplicate slug/SKU (any case), rejected file, reserved/unknown `reason`, malformed body, malformed admin filter, bad `display_as`/`swatch_hex`, bad `to_product`                           |

> **Every `INVENTORY_*` code above is raised** (§9 since 1.7.0 — the old "some
> declared codes never fire" caveat is retired). The generic codes still cover
> the cases with no domain code: a missing product/variant is `NOT_FOUND`; a
> taken SKU/slug and a rejected file are `VALIDATION_ERROR` with the field in
> `details`. **Match on what actually returns.**

Auth failures follow `_conventions.md`: `AUTHENTICATION_REQUIRED` /
`AUTHENTICATION_FAILED` (401, refresh only on `details.reason ===
"token_not_valid"`), `PERMISSION_DENIED` (403).

## Dependency order — the build order for Phases 3 and 4

`Department` → `Category` (child needs a same-department parent, depth ≤ 3; a
leaf needs a `ProductType`) → `Brand`; `ProductType` → `Attribute` →
`AttributeValue`; `Product` needs a `Brand` and a **leaf** `Category`; `Variant`
needs a `Product` plus axis `AttributeValue`s; `Image` / `SpecificationRow` /
attribute links / `RelatedLink` need a `Product`; `StockMovement` needs a
`Variant`; **publish needs ≥ 1 active variant AND ≥ 1 image**, and a published
product keeps both until it is archived.

That chain is the reason taxonomy is its own phase and comes first.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

**Still open from 1.2.0:**

1. **Variant-axis coverage is not enforced on create.** We validate client-side.
   Should the server enforce it?
2. **Permission keys are descriptive, not enforced.** Every `is_staff` account
   can do everything except the eight deletes — including taxonomy writes the
   concept drafts describe as Admin-only.
3. **Image URLs are relative paths** — the consumer prefixes the origin.
4. **CORS and the base URL are deployment configuration**, not contract. Needed
   for Phase 10.
5. **No machine-readable request-body schemas** — writable fields are §7 prose.

**Resolved since 1.2.0** (kept so the history reads): numeric attribute range
filters (1.7.0, public only); single-record GET on taxonomy (1.3.0);
stock-movement filters (1.3.0); "declared codes never fire" (1.7.0 — all raised);
image derivatives (1.11.0, `?w=`); no single-variant GET / no product
back-reference on a variant (1.3.0 — `GET variants/<id>/`, `product_id`/
`product_name`; closes open questions 43 and 44).

**New at 1.16.1:**

6. **Staff image preview needs a Bearer header that `<img src>` cannot send.**
   How is the admin portal meant to render a draft or archived product's
   gallery (and an inactive category's image) — fetch-as-blob with the token, a
   cookie-authenticated variant of the media routes, or signed URLs? Assumption
   until answered: fetch with the token and use a blob URL inside the editor.
7. **Brand logo staff preview is contradictory.** INTEGRATION §7 (Media files,
   Returns) lists "an inactive brand's" image among staff previews served
   `private, no-store`; §7 Requires-state and API.md §13.2 say an inactive
   brand's logo is a 404 with no staff exception (only the category image has
   one). Which is it? Assumption: 404 — render a placeholder for inactive
   brands.
8. **"Exactly four endpoints paginate" (§3) is stale.** `GET variants/` is
   paginated per §7 and API.md §9.0, making five. Assumption: paginated.
9. **Unknown admin `?category=<uuid>` is `NOT_FOUND` (404)** (API.md §7.1; not
   in INTEGRATION). That collides with the out-of-range-page 404, so on page > 1
   the client cannot tell a stale filter from a short list. Could it be
   `VALIDATION_ERROR` under `category`, like `?brand=`?
10. **`is_default: false` on the current default is undocumented.** Demotion is
    documented only as a side effect of setting another variant `true`. What
    does `PATCH { is_default: false }` on the sole default do — ignored, 400, or
    a product with no default? Our variant form always sends `is_default`.
11. **SKU format `^[A-Z0-9._-]+$` is in API.md §9.1 only**, not INTEGRATION §7.
    Contractual? Assumption: yes — validate it client-side.

## The typed layer

Generated in **Phase 3** (`modules/catalogue/taxonomy` — hand-written
`list/create/update/remove` × 6, shaped like `createResourceApi`) and **Phase 4**
(`modules/catalogue/products`, `modules/catalogue/stock`). Cut over to the real
API in Phase 10; `stock.fixtures.ts` survives only for `getVariantSummary`, which
**`GET /variants/<id>/` can now replace**.

Things for the API layer to absorb so no component sees them:

- **`attribute_value_ids` on write, `coordinates` on read.** The mapping belongs
  in `products.api.ts`, not in a form.
- **`display_order` from array position** on the specifications `PUT`.
- **The 404 on an out-of-range page** — translated to an empty page at the API
  layer, so `DataTableShell` never renders an error for it.
- **Multipart only when a file is attached** (brand `logo`, category `image`);
  **`null` in JSON to remove** one; omit the key to leave it unchanged.
- **Return shapes that are not what the path suggests:** both wholesale `PUT`s
  return `ProductAdminDetail`; the related `POST` returns `RelatedLink`.
- **Media paths are relative** — one helper prefixes the API origin for
  `url` / `logo_url` / `image_url` / `primary_image_url` (and adds `?w=` where a
  thumbnail is wanted).
