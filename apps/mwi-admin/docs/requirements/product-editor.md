# mwi-admin product editor — Tuned Requirements

> Format: mint-module-builder v1
> Generated: 2026-12-11 · Contract: `docs/api-contracts/inventory.md` (1.16.1)
> Decisions: two `/new-module` rounds with the owner, 2026-12-11. This document
> cites the contract digest; it does not restate field limits that live there.
> **Supersedes** `docs/design/forms.md` §0–§2 and the 2026-12-09 "update in place
> (tabs)" decision in `docs/requirements/mwi-admin-rebuild.md`.

## Project Overview

Entering and maintaining a product in the staff console took a four-field
create page, a redirect, six tabs, three separate Save buttons and a modal per
variant, per image batch and per related link. The owner's verdict: too many
screens, hard to interact with. This work replaces `/catalogue/products/new`
and `/catalogue/products/[id]` with **one page** — the same page for create and
edit — modelled on the single-page editors of the large commerce admins: a main
column of work, a rail of status and organisation, an inline variant grid, and
one Save. The list page is unchanged.

**Confirmed decisions (owner, 2026-12-11):**

| #   | Decision                                                                          |
| --- | --------------------------------------------------------------------------------- |
| 1   | One page, two columns; the same page for create and edit. No tabs.                |
| 2   | One Save for the page. Only changed sections are written, in order.               |
| 3   | `/new` is the full editor. Nothing exists on the server until the first Save.     |
| 4   | Variants: inline grid + a combination generator. No modal.                        |
| 5   | A new variant row takes an opening stock; Save records an `initial` ledger entry. |
| 6   | Image alt text is pre-filled from the product name; no blocking describe step.    |
| 7   | On a new product the slug follows the name until edited by hand.                  |
| 8   | The list page (`/catalogue/products`) is out of scope.                            |

---

## Module Breakdown

| #   | Module   | Type           | Route                                             | Template / Approach                                                | Depends on | Parallel-safe? |
| --- | -------- | -------------- | ------------------------------------------------- | ------------------------------------------------------------------ | ---------- | -------------- |
| 1   | Products | `[MULTI_PAGE]` | `/catalogue/products` · `/new` · `/[id]` (exists) | List untouched. `/new` + `/[id]` → one `FormWrapper` page, bespoke | —          | inline         |

**Type key:** `[MULTI_PAGE]` — DataTableShell + FormWrapper, 2–4 routes.

One module, so it builds inline — no dispatch.

---

## Reuse Map

### Must reuse

| Asset                                                          | Path                                                             | Used for                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| `FormWrapper`, `useFormInstance`, `useFormControls`            | `@peppermint/admin`                                              | The page's single form engine                              |
| `FormSection`                                                  | `@peppermint/admin`                                              | Title row inside every editor card                         |
| `StatusBadge`, `ModuleErrorBoundary`, `useAppMutation`         | `@peppermint/admin`                                              | Header status, boundary, Publish/Archive/Delete            |
| Every `products.api.ts` function                               | `modules/catalogue/products/products.api.ts`                     | All writes — signatures and mappings unchanged             |
| `productKeys`                                                  | `modules/catalogue/products/products.keys.ts`                    | Invalidation                                               |
| `useProduct`, `usePublishProduct`, `useArchiveProduct`, …      | `modules/catalogue/products/products.hooks.ts`                   | Detail read; header actions                                |
| Spec / coordinate / facet / category helpers                   | `modules/catalogue/products/products.utils.ts`                   | `specRowsToGroups`, `findDuplicateSpec`, `publishBlockers` |
| Error helpers and copy                                         | `modules/catalogue/products/products.constants.ts`               | `productsRefusalFor`, `variantWriteMessage`, …             |
| `ProductCategorySelect`                                        | `modules/catalogue/products/components/product-category-select/` | Leaf-only category picker                                  |
| `openBlockedDialog`                                            | `modules/catalogue/products/components/blocked-dialog/`          | Publish / delete refusals                                  |
| `ProductEditLoading` / `NotFound` / `Failure`                  | `modules/catalogue/products/components/product-edit-states/`     | `/[id]` load states                                        |
| `AuthedImage`, `ProductPicker`, `MoveButtons`                  | `apps/mwi-admin/components/`                                     | Saved thumbnails, related picker, reorder                  |
| `useAttributes`, `useAttributeValues`, `useBrands`, tree hooks | `modules/catalogue/taxonomy`                                     | Axes, facets, brand, category → product type               |
| `createStockMovement` (via the stock module barrel)            | `modules/catalogue/stock`                                        | Opening stock                                              |
| `slugify`, `SLUG_PATTERN` · `toMoneyString`                    | `lib/slug.ts` · `lib/money.ts`                                   | Slug auto-follow; money on the wire                        |
| `useCanUse`                                                    | `lib/superadmin.ts`                                              | Superadmin gate on product/variant delete                  |

### Must not rebuild

- The `attribute_value_ids` ↔ `coordinates` mapping (`products.utils.ts` + `products.api.ts` only).
- The leaf-only category picker.
- A second copy of `slugify` or of the money stringifier.
- The list page, its columns and its row actions.

### Removed by this work

`components/basics-tab`, `variants-tab`, `variant-form`, `variant-axis-fields`,
`specifications-tab`, `attributes-tab`, `images-tab`, `image-describe-form`,
`related-tab`, `publish-readiness-strip`, `product-identity-fields`.

### Build sequence

- **Independent (parallel-safe):** none — one module, built inline.

---

## Module: Products `[MULTI_PAGE]`

**Type**: `[MULTI_PAGE]`
**Route**: `/catalogue/products/new` · `/catalogue/products/[id]`
**Description**: One page on which a product is entered, completed, published and maintained.

### Entity

Unchanged — `ProductAdminDetail`, `VariantAdmin`, `Image`, `SpecificationRow`,
`ProductAttributeLink`, `RelatedProductRef` in `products.types.ts`, typed from
the digest §Models. `ProductStatus`: `draft` "Draft" · `published` "Published" ·
`archived` "Archived".

### List Page

Out of scope (decision 8). "New" and "Open" already point at the two routes.

### API

No new endpoint. Every write is one the module already calls.

### Form — one page, not steps

`FormWrapper` with one `finalSubmitFn`; **no `FormShell`** (its fixed `md`
container and Cancel/Submit footer do not fit a two-column editor with header
actions). App-level chrome: header, two-column grid, sticky save bar.

**Header**: back link "Products" (confirms when dirty) · product name or "New
product" · `StatusBadge` · actions on a saved product — **Publish** (draft /
archived; "Save and publish" when dirty), **Archive** (published), **Delete…**
(superadmin).

**Main column**, in order:

1. **Details** — `name` (TextInput, autofocus on new) · `short_description`
   (Textarea, 2 rows) · `description` (Textarea, 6 rows) · `video_url` (TextInput).
2. **Media** — dropzone tile + thumbnail grid. Dropped files appear at once
   (staged). Per tile: primary marker, move earlier/later, remove. Clicking a
   tile opens a detail modal: large preview, alt text, and — for a staged image
   on a product with variants — "Shows for" (whole product or one variant).
   Variant binding is upload-only (digest: PATCH is metadata only).
3. **Pricing** / **Variants** — shape depends on the product type:
   - _No category yet_: one line asking for a category first.
   - _Type has no variant axes_ ("Pricing"): plain fields for the single
     variant — SKU · Price · Compare-at · Cost · Opening stock (new) or On hand
     with ledger link (saved) · Low-stock threshold · Barcode · Weight · Active.
   - _Type has axes_ ("Variants"): a generator (one MultiSelect per axis, an
     optional price for the new rows, **Generate n variants** — only missing
     combinations are added) above an inline grid. Row: expand · one Select per
     axis · SKU · Price · Compare-at · Stock (opening / on hand) · Active ·
     remove. Expanded: Suffix · Cost · Barcode · Weight · Low-stock threshold ·
     Default. **Add variant** appends one empty row.
4. **Specifications** — groups; each a name plus label/value rows; add/remove
   row and group; move group up/down.
5. **Related products** — list (name · relation) + a `ProductPicker` that
   appends a staged link; relation chosen on the staged row (Similar / Accessory).
6. **Search listing** — `slug` (URL preview; auto-follows the name on a new
   product until edited; a changed live slug warns and confirms on Save) ·
   `meta_title` · `meta_description`.

**Rail**, in order:

1. **Status** — status word, first-published date, the publish checklist
   (1 active variant · 1 image, computed live from the form) and the line that
   publishing shows the product on every storefront surface at once.
2. **Organisation** — `category` (`ProductCategorySelect`, with the product-type
   line) · `brand` (Select) · `tags` (TagsInput, ≤ 20) · `is_featured` (Switch).
3. **Filters** — one MultiSelect per non-axis attribute of the type; axis
   attributes are never offered here.
4. **Warranty & release** — `warranty_months` · `warranty_note` · `release_year`.

**Save bar** (sticky, bottom): state line ("Unsaved changes" / "All changes
saved" / "Nothing saved yet") · **Discard** · **Save** ("Save draft" before the
first save).

**Validation (client, before any write):**

- `name`, `slug`, `brand`, `category` required; `slug` matches `SLUG_PATTERN`.
- `release_year` 1990–2100; `warranty_months` ≥ 0; tags ≤ 20, each ≤ 30;
  `video_url` empty or `https://…` ≤ 500.
- Variant rows (not removed; a wholly blank unsaved row is ignored): SKU
  required and `^[A-Z0-9._-]+$`; price > 0; compare-at above price; **every
  axis set** (the axis-completeness guard — server does not enforce it); no two
  rows with the same combination; no two rows with the same SKU.
- Specifications: group name, label and value required on any non-empty row;
  no repeated group + label (`findDuplicateSpec`).
- Category guard: on a saved product, a move to a category of a different
  product type is refused client-side while saved variants carry coordinates.
- A failed validation names the count, scrolls to the first field and marks
  the card.

### Save — the orchestration

One click, sections in this order; a section with no change makes no call.

| #   | Section        | Calls                                                                                                  | On failure                                 |
| --- | -------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| 1   | Details        | new: `POST /products/` · saved: `PATCH /products/<id>/`                                                | **stop** — nothing else is attempted       |
| 2   | Variants       | deletes → updates → creates; each create with opening stock > 0 then `POST …/stock-movements/ initial` | row keeps its edits; other rows continue   |
| 3   | Specifications | `PUT …/specifications/`                                                                                | card keeps its edits                       |
| 4   | Filters        | `PUT …/attributes/`                                                                                    | card keeps its edits                       |
| 5   | Media          | uploads → metadata patches → deletes (so a published product never passes through zero images)         | tile keeps its edits; other tiles continue |
| 6   | Related        | deletes → creates                                                                                      | row keeps its edits                        |

After the run the detail is re-read and the form is rebased on it: saved
sections take the server's values and stop being dirty; failed rows/sections
keep the operator's values, stay dirty, and their card shows the reason. On
`/new`, a successful step 1 moves the address to `/catalogue/products/<id>`
without remounting the page, so later failures lose nothing.

### View Page

None — the editor is the detail.

### Relationships

| Field              | References                     | Type        |
| ------------------ | ------------------------------ | ----------- |
| `brand`            | taxonomy Brand                 | select-one  |
| `category`         | taxonomy Category (leaf only)  | select-one  |
| `product_type`     | taxonomy ProductType           | display     |
| variant axes       | taxonomy Attribute (axis)      | select-one  |
| filters            | taxonomy Attribute (non-axis)  | select-many |
| `related`          | Products                       | select-many |
| variant stock link | `/catalogue/stock/<variantId>` | display     |

### UI States

| State               | Trigger                            | UI behavior                                                                                    |
| ------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| New                 | `/new`                             | Empty editor, name focused, bar reads "Nothing saved yet", Save disabled until something typed |
| Loading             | `/[id]` detail in flight           | `ProductEditLoading`                                                                           |
| Not found           | 404 on the detail                  | `ProductEditNotFound`                                                                          |
| Request failed      | detail read failed                 | `ProductEditFailure` with retry                                                                |
| Ready / clean       | data present, no edits             | Bar reads "All changes saved", Save and Discard disabled                                       |
| Dirty               | any edit                           | Bar reads "Unsaved changes"; leaving via Back or closing the tab asks first                    |
| Saving              | Save in flight                     | Save shows loading; inputs disabled                                                            |
| Partly saved        | a section or row was refused       | Red notification naming the cards; each card carries its reason inline; the rest is saved      |
| Options loading     | category chosen, attributes pend   | Variants and Filters cards show a loader line; Save is refused with a field message            |
| No axes             | type declares no variant axis      | "Pricing" card with plain fields                                                               |
| Empty collections   | no images / specs / related        | One orienting line plus the add control                                                        |
| Staged removal      | a saved variant/image/link removed | Row struck through with Undo; variant row says how many images go with it                      |
| Permission-denied   | not superadmin                     | Product Delete and saved-variant remove are absent (not disabled)                              |
| Pending publish etc | Publish / Archive / Delete         | Button loading                                                                                 |

### Error → UI Behavior

| `error.code`                                       | UI does                                                                              | Source                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------- |
| `VALIDATION_ERROR` on product (e.g. taken slug)    | Field error from `details`; Details/Search-listing card reason; run stops            | `api-contracts/inventory.md` |
| `INVENTORY_PRODUCT_CATEGORY_INVALID`               | Organisation card reason; run stops                                                  | same                         |
| `VALIDATION_ERROR` on variant (`details.sku`)      | Variants card reason "SKU …"; that row stays dirty                                   | same                         |
| `INVENTORY_VARIANT_COORDINATES_TAKEN` / `_INVALID` | Variants card reason; row stays dirty                                                | same                         |
| `INVENTORY_VARIANT_DELETE_BLOCKED` (409)           | Variants card reason: has stock history — undo the removal and switch it off instead | same                         |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` on variant     | Variants card reason: archive the product first                                      | same                         |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` on image       | Media card reason: last image of a published product                                 | same                         |
| `INVENTORY_PRODUCT_PUBLISH_BLOCKED` on publish     | Blocking dialog listing what is missing; each line scrolls to its card               | same                         |
| `INVENTORY_PRODUCT_DELETE_BLOCKED`                 | Blocking dialog: only a never-published draft can go                                 | same                         |
| `INVENTORY_PRODUCT_SPEC_DUPLICATE`                 | Caught client-side; if it still arrives, Specifications card reason                  | same                         |
| `INVENTORY_IMAGE_VARIANT_MISMATCH` / image 400     | Media card reason with the file name; tile stays staged                              | same                         |
| `INVENTORY_RELATED_*`, related 400 / 404           | Related card reason (`relatedWriteMessage`)                                          | same                         |
| `INVENTORY_STOCK_*` on opening stock               | Variants card reason: variant saved, opening stock not recorded — use the ledger     | same                         |
| `INVENTORY_PRODUCT_STATUS_INVALID`                 | Notification: status already changed — refresh                                       | same                         |
| anything else                                      | Card reason with `getApiErrorMessage`                                                | `lib/api.ts`                 |

### Field → API Mapping

Unchanged from the existing typed layer; the editor's form shape is flattened
at the save boundary into the value types `products.api.ts` already takes.

| Form field                                             | DTO field / call                                                         | Notes                                                 |
| ------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------- |
| `name` … `video_url` (14 fields)                       | same names on `POST` / `PATCH /products/`                                | `ProductBasicsFormValues`; create accepts all 14      |
| `variants[].axisValues`                                | `attribute_value_ids`                                                    | via `axisValuesToIds`, in `products.api.ts` only      |
| `variants[].price` / `compare_at_price` / `cost_price` | decimal strings                                                          | `toMoneyString`                                       |
| `variants[].opening_stock`                             | `POST /variants/<id>/stock-movements/`                                   | `reason: "initial"`, positive quantity; new rows only |
| `groups`                                               | bare array on `PUT …/specifications/`                                    | `display_order` from position                         |
| `facetValues`                                          | `{ attribute_value_ids }` on `PUT …/attributes/`                         | non-axis only                                         |
| `images[]` staged                                      | multipart `image`, `alt_text`, `variant?`, `display_order`, `is_primary` | blank alt → "<name> — image n"                        |
| `images[]` saved                                       | `PATCH /images/<id>/` `alt_text`, `display_order`, `is_primary`          | file immutable                                        |
| `related[]` staged                                     | `to_product`, `relation`                                                 | delete takes `link_id`                                |

### Permissions

- **Allowed roles:** any signed-in staff account for every write except
  `DELETE /products/<id>/` and `DELETE /variants/<id>/`, which are superadmin
  (`inventory.product.delete`, `inventory.variant.delete` — digest "The eight
  superadmin-only deletes"). Image delete and related unlink are admin-available.
- **Denied behavior:** the two superadmin controls are absent for an admin.
  An admin can still remove an _unsaved_ variant row.

### Post-success Navigation

- **On create:** stays on the page; the address becomes `/catalogue/products/<id>`.
- **On edit:** stays on the page.
- **On delete:** `/catalogue/products`.
- **On publish / archive:** stays on the page.

### Flow synthesis

- **GREEN** — every section write.
- **YELLOW** — one Save composed from six endpoints; opening stock composed
  from variant create + `initial` movement; `/new` holding everything client-side
  until the first `POST`.
- **RED (not blocking, recorded as a backend request)** — an atomic
  whole-product write. Without it a Save can land partly; the fallback shipped
  here is per-section reporting with nothing lost. Also: PATCH of an image's
  `variant`, so "Shows for" could be changed after upload.
