# API Contract — Inventory

> Synced from: `docs/backend/inventory/` · backend version **1.2.0**
> (2026-08-18) · synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin inventory` when the Change History moves past
> 1.2.0.

**Base path:** `/api/v1/inventory/` · **51 endpoints, of which 44 are this app's**
(41 `catalogue_management` + 3 `stock_management`; the other 7 are the public
storefront and belong to `apps/mwi-web`). Plus 2 of the 3 shared media routes.

Phase 3 (taxonomy) and Phase 4 (products + stock).

The backend calls this app "the heart of the system", and the dependency order in
§6 is why: nothing else in the catalogue can be built before the taxonomy exists.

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
- **Boolean filter params activate only on `true` / `1`.** Any other value —
  **including `false`** — _deactivates_ the filter rather than inverting it. So
  there is no way to ask for "not featured"; build the control as a toggle, never
  as a tri-state that sends `false`.
- Admin endpoints use the project default throttle (1000/hour authenticated).

### Pagination — exactly four endpoints paginate

| Paginated                            | Not paginated              |
| ------------------------------------ | -------------------------- |
| admin product list                   | **all six taxonomy lists** |
| stock movement list (newest first)   | product detail sub-lists   |
| low-stock list (lowest stock first)  |                            |
| _(public product listing — mwi-web)_ |                            |

> **An out-of-range `?page=` returns the generic `NOT_FOUND` (404), not an empty
> page.** §9, explicit — it is DRF paginator behaviour. `DataTableShell` must
> treat that 404 as _"this page is empty"_ and fall back to page 1, **not** as an
> error state. A stale bookmark or a deletion that shortened the list is the
> common way to hit it, and an error screen there looks like a broken app.

### The eight superadmin-only deletes

`department` · `category` · `brand` · `product_type` · `attribute` ·
`attribute_value` · `product` · `variant`.

An admin session gets **`PERMISSION_DENIED` (403)** and, per §3, _"should not be
shown the control at all"_. Read the set from `requires_superadmin` in
`registry_export.json` — **never hardcode it** (`lib/superadmin.ts`).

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
   * A storage path, NOT a URL. Render from `/inventory/brands/<id>/logo/`
   * instead — this field is unusable in an <img src>.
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
  /** Immutable once any AttributeValue exists. */
  value_type: AttributeValueType;
  unit: string;
  is_filterable: boolean;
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
   * Server-derived from value_text for integer/decimal attributes. READ-ONLY —
   * never send it. Serialized as a decimal string ("16.000").
   */
  value_number: string | null;
  display_order: number;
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
  /** Uppercased server-side. Unique; a collision is a plain VALIDATION_ERROR. */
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
export type RelatedRelation = "accessory" | "similar";
/** Derived, read-only. */
export type Availability = "in_stock" | "low_stock" | "out_of_stock";

/**
 * Six values, but the HTTP API accepts only four.
 * `sale` and `cancellation_return` are order-driven and REJECTED here —
 * never offer them in the movement form.
 */
export type StockReason =
  | "initial"
  | "goods_received"
  | "correction"
  | "damage"
  // order-driven only; read on the ledger, never written
  | "sale"
  | "cancellation_return";
```

## Endpoints

### The six taxonomy resources

`departments/` · `categories/` · `brands/` · `product-types/` · `attributes/` ·
`attribute-values/`

Each has exactly four methods — `GET` (list), `POST`, `PATCH /<id>/`,
`DELETE /<id>/` (**superadmin**). **None has a single-record GET: the list _is_
the read surface**, so every edit form is populated from the row already in
hand, and every list is unpaginated. That is what makes `ModalTableShell` the
right shell for all six.

**All lists return active _and_ inactive rows.** `is_active` is a field to render
and filter on client-side, not a server filter.

| Resource            | Writable fields                                                                                           | Filters                | Delete conflict                        |
| ------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------- |
| `departments/`      | `name`, `slug`, `description`, `display_order`, `is_active`                                               | —                      | `INVENTORY_DEPARTMENT_IN_USE` 409      |
| `categories/`       | `department`, `parent`, `product_type`, `name`, `slug`, `description`, `display_order`, `is_active`       | —                      | `INVENTORY_CATEGORY_IN_USE` 409        |
| `brands/`           | `name`, `slug`, `logo` (file), `description`, `is_active`                                                 | —                      | `INVENTORY_BRAND_IN_USE` 409           |
| `product-types/`    | `name`, `description`                                                                                     | —                      | `INVENTORY_PRODUCT_TYPE_IN_USE` 409    |
| `attributes/`       | `product_type`, `name`, `code`, `value_type`, `unit`, `is_filterable`, `is_variant_axis`, `display_order` | `?product_type=<uuid>` | `INVENTORY_ATTRIBUTE_IN_USE` 409       |
| `attribute-values/` | `attribute`, `value_text`, `display_order`                                                                | `?attribute=<uuid>`    | `INVENTORY_ATTRIBUTE_VALUE_IN_USE` 409 |

**Every `*_IN_USE` is a 409 and names what still references the row.** Render it
as a blocking dialog, not a toast — the operator has to go and detach something.

#### The category tree

`GET /categories/` returns **the full tree, flat**, active and inactive. Rebuild
from `parent`. The rules:

- **Depth ≤ 3**, no cycles, no self-parent.
- **A child's `department` must equal its parent's.** Department is inherited
  down, not chosen freely.
- **Only a category with a `product_type` can hold products.** One with
  `product_type: null` is _structural_ — and a structural category **silently**
  cannot hold products, which is why distinguishing the two visually is the most
  consequential thing on the screen.
- **`product_type` locks once products exist in the category** →
  `INVENTORY_CATEGORY_TYPE_LOCKED` (400). The plan does not mention this code;
  the tree form must handle it.

`INVENTORY_CATEGORY_TREE_INVALID` (400) covers department mismatch, depth > 3,
cycle, and self-parent — four causes, one code, so the inline message has to say
which from what the form knows.

#### Attributes — the decision that shapes the storefront

`is_variant_axis` versus `is_filterable` is the field pair a new operator gets
wrong, and **getting it wrong is only discoverable on the storefront**:

- **axis** → the value becomes a variant coordinate and drives the variant
  picker.
- **filterable** → the value becomes a storefront facet.

`value_type` is **immutable once any value exists** →
`INVENTORY_ATTRIBUTE_TYPE_LOCKED` (400). `code` is ASCII snake_case and unique
per product type.

#### Attribute values

`value_number` is **server-derived and read-only** — never send it.
`INVENTORY_ATTRIBUTE_VALUE_INVALID` (400) fires when `value_text` does not parse
as the attribute's `value_type`, **or is not `true`/`false` for a boolean**.

#### Brand logos

`logo` is a **file** (JPEG/PNG/WEBP, **≤ 2 MB**, content-validated by decoding —
never by extension), sent multipart. Note the limit: **2 MB for a logo, 5 MB for
a product image.** A rejected file is a plain `VALIDATION_ERROR` (400).

Render from **`/inventory/brands/<id>/logo/`**, never from the `logo` path in the
JSON. Deactivating a brand **404s its logo endpoint** — so an inactive brand's
row must not show a broken image.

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

**List filters:** `?status=`, `?category=<uuid>` (**includes descendants**),
`?brand=<uuid>`, `?q=` (name **or variant SKU** substring), `?featured=`
(`true`/`1` only).

**Writable on create/update:** `name`, `slug`, `brand`, `category`,
`short_description`, `description`, `tags` (**≤ 20 strings, each ≤ 30 chars,
lowercased**), `warranty_months`, `warranty_note`, `release_year`
(**1990–2100**), `is_featured`, `meta_title`, `meta_description`.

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

**Delete is narrow.** `INVENTORY_PRODUCT_DELETE_BLOCKED` (400) unless the product
is `draft`, **never published**, and has **no stock movements anywhere on its
variants**. A draft delete also removes the product's image files from storage.
So the delete control is not merely superadmin-gated — it is unavailable on
almost every product that matters, and the confirm has to say why when it fails.

#### Publish

Requires **≥ 1 active variant AND ≥ 1 image**.
`INVENTORY_PRODUCT_PUBLISH_BLOCKED` (400) — **the message lists every blocker**,
so render it as a blocking dialog that names the missing pieces and deep-links to
the offending tab.

`INVENTORY_PRODUCT_STATUS_INVALID` (400) — publishing an already-published
product, or archiving one that is not published.

**Publishing makes the product appear on every public surface at once**; the
confirm should say so. First publish sets `published_at`, which is never reset —
so archiving and re-publishing does not make a product look new.

### Specifications — `PUT /products/<id>/specifications/`

**Replaces the sheet wholesale.** Sends a **bare JSON array** of
`{ group (≤100), label (≤150), value (≤500) }` — **plain text only**, and
`display_order` comes from **array position**, so do not send it.

`INVENTORY_PRODUCT_SPEC_DUPLICATE` (400) — the payload repeats a `group`+`label`
pair. The plan does not mention this code; the repeatable-group editor must catch
it, ideally before submit.

### Product attribute links — `PUT /products/<id>/attributes/`

**Replaces wholesale.** Sends **`attribute_value_ids: string[]`** — an array of
UUIDs, not objects.

Every id must exist, belong to the product's type, and **not be a variant-axis
attribute**. `INVENTORY_VARIANT_COORDINATES_INVALID` (400) is the code, and its
message means _"you sent an axis value here; set it on a variant instead"_ —
deep-link to the Variants tab.

### Related products

| Endpoint                  | Method | Send                                         | Available to             |
| ------------------------- | ------ | -------------------------------------------- | ------------------------ |
| `/products/<id>/related/` | POST   | `to_product`, `relation` (default `similar`) | admin                    |
| `/related/<link_id>/`     | DELETE | —                                            | **admin** (not SA-gated) |

The delete takes the **link's** id, from `related[].link_id` on the admin detail
— not the product's id.

`INVENTORY_RELATED_SELF_LINK` (400) and `INVENTORY_RELATED_DUPLICATE` (400) —
neither is in the plan. The link is **one-directional**: only the `from` side
shows it, and only while the target is published.

### Variants

| Endpoint                   | Method | Permission key                      |
| -------------------------- | ------ | ----------------------------------- |
| `/products/<id>/variants/` | POST   | `inventory.variant.create`          |
| `/variants/<id>/`          | PATCH  | `inventory.variant.update`          |
| `/variants/<id>/`          | DELETE | `inventory.variant.delete` · **SA** |

**Writable:** `sku`, `name_suffix`, `price` (> 0), `compare_at_price` (**must
exceed `price`** when set), `cost_price`, `low_stock_threshold`, `is_default`,
`is_active`, `barcode`, `weight_grams`, and —

> **`attribute_value_ids`, not `coordinates`.** The write field is a flat array
> of AttributeValue UUIDs; `coordinates` is the _read_ shape. On update, sending
> it **replaces the whole set**. The plan calls this field `coordinates`; that
> name would 400.

Coordinate rules: values must be **variant-axis** attributes of the product's
type, **one value per axis**, and the combination must be **unique within the
product**.

`stock_cached` and `availability` are **derived and read-only** — never in the
form. `stock_cached` starts at 0 and changes **only** through a stock movement.

**The first variant is forced `is_default = true`**; setting `is_default` later
demotes the previous default. Deactivating (`is_active: false`) removes a variant
from the storefront **without deleting its history** — which is the move to offer
when a delete is blocked.

> ### ⚠ Axis coverage is not enforced server-side — the client must validate it
>
> §9, verbatim: _"a variant may omit an axis (its `coordinates_key` simply
> reflects the values given); duplicate combinations are what is rejected.
> Complete coordinates are a client-side authoring concern for now."_
>
> A variant silently missing an axis breaks the storefront's variant picker, and
> nothing on the admin side will ever tell you. **This is the single most
> important client-side guard in the whole build** (open question 4).

Errors: `INVENTORY_VARIANT_COORDINATES_INVALID` (400 — non-axis attribute, wrong
type, or a duplicated axis), `INVENTORY_VARIANT_COORDINATES_TAKEN` (400 — another
variant has that combination), `INVENTORY_VARIANT_DELETE_BLOCKED` (**409** —
stock history or a protected reference; _deactivate instead_), and a taken `sku`
as a plain `VALIDATION_ERROR` (400).

### Product images

| Endpoint                 | Method           | Permission key           | Available to             |
| ------------------------ | ---------------- | ------------------------ | ------------------------ |
| `/products/<id>/images/` | POST (multipart) | `inventory.image.create` | admin                    |
| `/images/<id>/`          | PATCH            | `inventory.image.update` | admin                    |
| `/images/<id>/`          | DELETE           | `inventory.image.delete` | **admin** (not SA-gated) |

**Upload:** `image` (JPEG/PNG/WEBP, **≤ 5 MB**, content-validated by decoding),
**`alt_text` (required)**, `variant?`, `display_order`, `is_primary`.

**Update is metadata only — `alt_text`, `display_order`, `is_primary`. The file
itself is immutable: delete and re-upload to replace it.** So there is no
"replace image" control, only remove-then-add.

Behaviours: the **first image is forced `is_primary`**; a new primary demotes the
old; **deleting the primary auto-promotes the lowest-ordered survivor**; a delete
removes the stored bytes.

Errors: `INVENTORY_IMAGE_VARIANT_MISMATCH` (400 — the variant belongs to another
product) and — reusing the publish code —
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

> **Low-stock covers only active variants of _published_ products.** So a draft
> product's depleted variant never appears in the queue. The screen should say
> what it covers, or an operator will trust it as the whole picture.

Errors: `INVENTORY_STOCK_QUANTITY_INVALID` (400 — quantity is 0; not in the
plan), `INVENTORY_STOCK_INSUFFICIENT` (**409** — would take stock below zero; the
message states on-hand versus requested), `VALIDATION_ERROR` (400 — a reserved
`reason`).

**The stock-movement list has no filters.** No `?reason=`, no date range, no
ordering param (§9). **Do not build filter UI that cannot be wired.**

### Media routes — rendered, not fetched

| Route                              | Notes               |
| ---------------------------------- | ------------------- |
| `GET /inventory/images/<id>/file/` | Product image bytes |
| `GET /inventory/brands/<id>/logo/` | Brand logo bytes    |

Both return **raw bytes** with `Cache-Control: public, max-age=86400` — **not**
the JSON envelope. Every `url` / `logo_url` in a JSON response is a **relative,
origin-less path**; prefix the API origin.

- **An `is_staff` Bearer token may fetch draft and archived products' image
  bytes.** That is exactly what makes editor preview work — so send the bearer
  token on image requests inside the editor. Publicly those 404, and the public
  cannot distinguish them from absent.
- **No derivatives and no thumbnails.** The stream serves the uploaded original
  (≤ 5 MB) and there are no resize params. A grid must lazy-load and constrain
  by CSS.
- A 404 covers unknown id, unpublished product, inactive brand, **and** a brand
  with no logo.

## Error codes

| Code                                    | HTTP | Where                                                                                           |
| --------------------------------------- | ---: | ----------------------------------------------------------------------------------------------- |
| `INVENTORY_DEPARTMENT_IN_USE`           |  409 | department delete                                                                               |
| `INVENTORY_CATEGORY_IN_USE`             |  409 | category delete                                                                                 |
| `INVENTORY_CATEGORY_TREE_INVALID`       |  400 | category write — dept mismatch, depth > 3, cycle, self-parent                                   |
| `INVENTORY_CATEGORY_TYPE_LOCKED`        |  400 | `product_type` change while products exist                                                      |
| `INVENTORY_BRAND_IN_USE`                |  409 | brand delete                                                                                    |
| `INVENTORY_PRODUCT_TYPE_IN_USE`         |  409 | product-type delete                                                                             |
| `INVENTORY_ATTRIBUTE_IN_USE`            |  409 | attribute delete                                                                                |
| `INVENTORY_ATTRIBUTE_TYPE_LOCKED`       |  400 | `value_type` change after values exist                                                          |
| `INVENTORY_ATTRIBUTE_VALUE_IN_USE`      |  409 | attribute-value delete                                                                          |
| `INVENTORY_ATTRIBUTE_VALUE_INVALID`     |  400 | `value_text` does not parse as the type                                                         |
| `INVENTORY_PRODUCT_CATEGORY_INVALID`    |  400 | non-leaf category, or an incompatible move                                                      |
| `INVENTORY_PRODUCT_DELETE_BLOCKED`      |  400 | not a never-published, movement-free draft                                                      |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED`     |  400 | publish without a variant/image — **and** deleting a published product's last image             |
| `INVENTORY_PRODUCT_STATUS_INVALID`      |  400 | publish/archive from the wrong status                                                           |
| `INVENTORY_PRODUCT_SPEC_DUPLICATE`      |  400 | repeated `group`+`label`                                                                        |
| `INVENTORY_RELATED_SELF_LINK`           |  400 |                                                                                                 |
| `INVENTORY_RELATED_DUPLICATE`           |  400 |                                                                                                 |
| `INVENTORY_IMAGE_VARIANT_MISMATCH`      |  400 |                                                                                                 |
| `INVENTORY_VARIANT_COORDINATES_INVALID` |  400 | non-axis value, wrong type, duplicated axis — **and** an axis value sent to `PUT …/attributes/` |
| `INVENTORY_VARIANT_COORDINATES_TAKEN`   |  400 |                                                                                                 |
| `INVENTORY_VARIANT_DELETE_BLOCKED`      |  409 | stock history — deactivate instead                                                              |
| `INVENTORY_STOCK_QUANTITY_INVALID`      |  400 | quantity is 0                                                                                   |
| `INVENTORY_STOCK_INSUFFICIENT`          |  409 | would go below zero                                                                             |
| `PERMISSION_DENIED`                     |  403 | an admin on one of the eight deletes                                                            |
| `NOT_FOUND`                             |  404 | a missing record — **and an out-of-range `?page=`**                                             |
| `VALIDATION_ERROR`                      |  400 | duplicate slug/SKU, rejected file, reserved `reason`, malformed body                            |

> ### ⚠ Some declared codes never fire
>
> §9, explicit. A missing product or variant returns generic **`NOT_FOUND`**; a
> taken SKU returns **`VALIDATION_ERROR`**; a rejected image file returns
> **`VALIDATION_ERROR`**. The specific `INVENTORY_*` constants for those cases
> exist and are unused. **Match on what actually returns**, and do not write a
> handler for a code that cannot arrive (open question 20).

## Dependency order — the build order for Phases 3 and 4

`Department` → `Category` (child needs a same-department parent, depth ≤ 3; a
leaf needs a `ProductType`) → `Brand`; `ProductType` → `Attribute` →
`AttributeValue`; `Product` needs a `Brand` and a **leaf** `Category`; `Variant`
needs a `Product` plus axis `AttributeValue`s; `Image` / `SpecificationRow` /
attribute links / `RelatedLink` need a `Product`; `StockMovement` needs a
`Variant`; **publish needs ≥ 1 active variant AND ≥ 1 image**.

That chain is the reason taxonomy is its own phase and comes first.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **Variant-axis coverage is not enforced on create.** We validate client-side.
   Should the server enforce it?
2. **Numeric attribute range filters are unimplemented.** `value_number` exists
   to power them; no `?attr.<code>_min=` param does, "despite internal
   references to that prefix".
3. **Permission keys are descriptive, not enforced.** Every `is_staff` account
   can do everything except the eight deletes — including taxonomy writes the
   concept drafts describe as Admin-only.
4. **No single-record GET on the six taxonomy resources.** Every edit form reads
   from the list. Intentional permanently?
5. **The stock-movement list has no filters** — no `?reason=`, no date range.
6. **Some declared `INVENTORY_*` codes never fire.** Which are contractual?
7. **No image derivatives**, and the stream serves the ≤ 5 MB original.
8. **Image URLs are relative paths** — the consumer prefixes the origin.
9. **CORS and the base URL are deployment configuration**, not contract. Needed
   for Phase 10.
10. **No machine-readable request-body schemas** — writable fields are §7 prose.

## The typed layer

Generated in **Phase 3** (`modules/catalogue/taxonomy` — `createResourceApi` × 6,
`createQueryKeys` × 6, array-form keys only) and **Phase 4**
(`modules/catalogue/products`, `modules/catalogue/stock`). Fixtures-first; Phase
10 is the cutover.

Three things for the API layer to absorb so no component sees them:

- **`attribute_value_ids` on write, `coordinates` on read.** The mapping belongs
  in `products.api.ts`, not in a form.
- **`display_order` from array position** on the specifications `PUT`.
- **The 404 on an out-of-range page** — translated to an empty page at the API
  layer, so `DataTableShell` never renders an error for it.
