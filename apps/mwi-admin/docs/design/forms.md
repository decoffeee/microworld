# mwi-admin — form design

**Confirmed 2026-09-14** by `/form-builder`, for the three non-trivial surfaces.
Everything else in the app is a single-group modal form and needs no spec.

Field order, grouping and intent come from
[`decisions.md` §7](./decisions.md) and are not relitigated here. This file owns
**control choice, exact order within a section, disclosure, validation UX and
fillability.**

Controls from `@peppermint/ui` (`Dropzone` from `@peppermint/ui/dropzone`).
State from `FormWrapper` / `FormShell` / `FormSection` — **never a hand-rolled
`useForm`.**

---

> **§0–§2 are superseded for products (owner decision, 2026-12-11).** The
> four-field `/new` page and the six-tab `/[id]` workbench described below were
> replaced by one single-page editor with one Save. The current design is
> [`docs/requirements/product-editor.md`](../requirements/product-editor.md) and
> `modules/catalogue/products/docs/AI.md`. The sections are kept as the record
> of what was tried; the control-level notes that still hold (leaf-only category
> picker, the axis-completeness guard, narrow number fields, `TagsInput`,
> stock through the ledger) were carried over.

## 0. The structural finding

> **The product editor's six tabs are six independent forms, not six steps of
> one.**

Each tab writes to a different endpoint with a different verb, and **there is no
call that saves a product whole**:

| Tab            | Write                                                                          |
| -------------- | ------------------------------------------------------------------------------ |
| Basics         | `PATCH /products/<id>/`                                                        |
| Variants       | `POST /products/<id>/variants/` · `PATCH /variants/<id>/` · `DELETE`           |
| Specifications | `PUT /products/<id>/specifications/` _(replaces)_                              |
| Attributes     | `PUT /products/<id>/attributes/` _(replaces)_                                  |
| Images         | `POST /products/<id>/images/` _(multipart)_ · `PATCH /images/<id>/` · `DELETE` |
| Related        | `POST /products/<id>/related/` · `DELETE /related/<link_id>/`                  |

**So `/catalogue/products/[id]` carries no `FormShell`.** `FormShell` owns one
submit footer, and a stepper would promise a single submission across all six
that the API cannot honour. The page is a header + readiness strip + `Tabs`, and
**each panel owns its own `FormWrapper`** — or, for the three collection tabs, no
form at all at the panel level.

Two kinds of tab, and the distinction decides the plumbing:

| Kind                                  | Tabs                                 | Shape                                   |
| ------------------------------------- | ------------------------------------ | --------------------------------------- |
| **Form** — edit, then save            | Basics · Specifications · Attributes | `FormWrapper` + one save                |
| **Collection** — each write immediate | Variants · Images · Related          | a table or gallery; add/edit in a modal |

`/catalogue/products/new` _is_ a single form with a single submit, so it is the
one product route that uses `FormShell`.

The same finding applies to `/company`: the profile and the hours are two
endpoints, so **two forms**, and stacking both in one scroll would put two
primary actions in view at once. They become two tabs.

---

## 1. Product · `/catalogue/products/new`

`FormWrapper` + `FormShell` (**no `steps`**) · `submitLabel="Create draft"`.

Four fields, so no `FormSection` chrome — a `Stack`. §7: ≤ 7 fields is a single
view with minimal chrome.

| Order | Field      | Control                                           | Notes                                                               |
| ----- | ---------- | ------------------------------------------------- | ------------------------------------------------------------------- |
| 1     | `name`     | `TextInput` `autoFocus`, full width               | placeholder `ASUS ROG Zephyrus G14 (2024)`                          |
| 2     | `slug`     | `TextInput` + a quiet **Derive from name** action | `description`: "Part of the storefront URL. Lowercase and hyphens." |
| 3     | `brand`    | `Select` `searchable`                             | from the unpaginated brands list                                    |
| 4     | `category` | `Select` `searchable`, **grouped by department**  | **leaves only**                                                     |

**The slug is client-supplied and never generated** (`inventory` §3) — so the
operator would otherwise type the product name twice. The _Derive from name_
action does the obvious transform on demand and leaves the field editable. Not an
`onChange` that rewrites as they type: that fights anyone correcting a slug on an
existing product.

**The category picker is the one field that can silently ruin the product.** A
structural category cannot hold products and nothing on the option would say so,
so:

- only leaves are in `data` — a structural category is **absent**, not disabled;
- each option shows its bound type as a suffix (`Laptops · Laptop`);
- `description`: "Only categories bound to a product type can hold products.";
- on selection, a read-only line appears: **"Product type: Laptop — copied from
  the category."** `product_type` is auto-copied and never settable, so this is
  a fact, not a field.

All four are required. **Marked with `required` for the accessible attribute but
`withAsterisk={false}`** — four asterisks out of four carry the same information
as none (§1, mark the minority), and `FormShell`'s `description` says it once:
"All four are needed to create the draft. Everything else comes after."

Zod: presence on all four; `slug` matched to `/^[a-z0-9]+(?:-[a-z0-9]+)*$/` with
the message **"Lowercase letters, numbers and hyphens only."** A duplicate slug
is a server-side `VALIDATION_ERROR` — surfaced on the field, not guessed at.

---

## 2. Product · `/catalogue/products/[id]`

Header (name · status · **Publish**) → readiness strip → `Tabs`.

### 2a. Basics — `FormWrapper`, one save

| Section         | Fields                                     | Controls                                                                                                     |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| **Identity**    | `name` · `slug` · `brand` · `category`     | as `/new`, plus the product-type line                                                                        |
| **Description** | `short_description` · `description`        | `Textarea autosize minRows={2}` — _"One line, on the product card."_ · `Textarea autosize minRows={6}`       |
| **Selling**     | `is_featured` · `release_year`             | `Switch` — _"Shows in the storefront's featured strip."_ · `NumberInput` `min={1990} max={2100}`, **narrow** |
| **Warranty**    | `warranty_months` · `warranty_note`        | `NumberInput min={0} suffix=" months"`, **narrow** · `TextInput`                                             |
| **Findability** | `tags` · `meta_title` · `meta_description` | `TagsInput maxTags={20}` — _"Up to 20. Lowercased automatically."_ · `TextInput` · `Textarea autosize`       |

`release_year` and `warranty_months` are three and two characters wide. **They
get narrow fields** — width is a silent hint about expected input, and a
full-width box for `2024` invites a paragraph.

`tags` is a `TagsInput`, not a comma-separated `TextInput`: the bound is **≤ 20
tags, each ≤ 30 chars**, and a chip control makes that countable. `maxTags`
enforces the first bound in the control; Zod enforces the second.

> **Changing the category is not an isolated edit.** When `category` is dirty
> **and** the product has variants carrying coordinates, an inline `Alert` sits
> above the save: _"Changing the category re-copies the product type. The save
> will be refused while variants still carry coordinates from the old type —
> clear them on the Variants tab first."_ The information is in hand before the
> round trip, so the operator is not taught by a 400.

### 2b. Variants — a table, with a modal per row

**Not an inline editable grid.** Eleven fields plus one control per variant axis
is far past a comfortable row, and §5's own escape — push overflow into a
row-expand — would bury the axis controls, which are the thing that must not be
missed.

Table columns: `SKU` · `Suffix` · **coordinates** · `Price` · `On hand` ·
`Default` · `Active` · row actions. Row actions: Edit · **Ledger** _(links to
`/catalogue/stock/<id>`)_ · Delete _(superadmin)_.

**The modal — five sections:**

| Section                     | Fields                                             | Controls                                                                                                                                    |
| --------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity**                | `sku` · `name_suffix`                              | `TextInput` required — _"Uppercased automatically. Must be unique across the shop."_ · `TextInput`, placeholder `16GB / 1TB / Eclipse Grey` |
| **What makes this variant** | one control **per variant-axis attribute**         | `Select` each, **all required**                                                                                                             |
| **Price**                   | `price` · `compare_at_price` · `cost_price`        | three `NumberInput`, `prefix="NPR "`, `decimalScale={2}`, in a `SimpleGrid cols={{ base: 1, sm: 3 }}`                                       |
| **Stock and shipping**      | `low_stock_threshold` · `weight_grams` · `barcode` | `NumberInput min={0}` narrow · `NumberInput suffix=" g"` narrow · `TextInput`                                                               |
| **Availability**            | `is_active` · `is_default`                         | two `Switch`                                                                                                                                |

> ### The axis section _is_ the completeness guard
>
> `inventory` §9: the server **accepts a variant missing an axis**, and
> _"complete coordinates are a client-side authoring concern for now."_ A variant
> short one axis breaks the storefront's variant picker and **nothing on the
> admin side ever reports it.**
>
> Rendering **one required `Select` per axis** makes the guard structural rather
> than a validation rule someone can later relax: there is no way to submit with
> an axis unset, because the control is required and present. The section's
> `action` slot reads **"3 of 3 set"** so the state is visible, not inferred.
>
> **When the product's type declares no axes**, the section renders one line
> instead of controls: _"This product type has no variant axes, so this product
> can have one variant only."_ That is true and not obvious — a second variant
> would carry the same empty coordinate set and be refused as
> `INVENTORY_VARIANT_COORDINATES_TAKEN`.

Two more things the controls say so the operator does not learn them from an
error:

- **Stock is not in this form.** The Stock section carries _"Stock on hand
  changes only through the ledger"_ with a link. `stock_cached` and
  `availability` are derived.
- **`is_default` is disabled and on for the first variant**, with the reason:
  _"The first variant is always the default."_

Zod: `price > 0`; `compare_at_price` **above** `price` via a cross-field
`refine`, message _"Must be above the price — it is the struck-through
'before' figure."_; `sku` non-empty. A taken SKU is a plain server
`VALIDATION_ERROR` on `sku`; a taken coordinate combination is
`INVENTORY_VARIANT_COORDINATES_TAKEN`, surfaced on the axis section.

**A blocked delete offers the real alternative.**
`INVENTORY_VARIANT_DELETE_BLOCKED` (409) means stock history exists, and the
dialog offers **Deactivate instead** — which removes the variant from the
storefront and keeps the history. An operator told only "no" goes looking for a
worse answer.

### 2c. Specifications — repeatable groups

`Accordion` of groups, because a spec sheet is _long, independent topics filled
in any order_ (§7). Each group: a name `TextInput` plus a `Table` of
`label` / `value` rows with per-row remove and drag-to-reorder.

- `display_order` **is not a field** — it comes from array position.
- `maxLength`: group 100, label 150, value 500.
- Empty state: _"No specifications yet — add a group to start."_
- Section `action`: **"Add group"**, and a row count per group in its accordion
  label.

**The duplicate check runs before submit.** `INVENTORY_PRODUCT_SPEC_DUPLICATE`
fires on a repeated `group` + `label` pair — and the whole payload is in hand, so
the collision is flagged on the offending row as it is typed. A round trip to
learn something the client already knows is a round trip wasted.

**The save is labelled "Replace specifications"**, because the `PUT` replaces the
sheet wholesale. "Save" would imply a merge.

### 2d. Attributes — facets only

One `MultiSelect` per **non-axis** attribute of the product's type, its options
being that attribute's values. Flattened to `attribute_value_ids` on submit.

> **Axis attributes are not rendered here at all.** Sending one is
> `INVENTORY_VARIANT_COORDINATES_INVALID`. Rather than catch that, the tab
> prevents it by construction and says why: _"RAM, Storage and Colour are
> variant axes — set those on the Variants tab."_ A form that cannot produce the
> error does not need to handle it.

Save labelled **"Replace attributes"**, same reasoning as the spec sheet.

### 2e. Images

`Dropzone` from `@peppermint/ui/dropzone` — `accept` JPEG/PNG/WEBP,
`maxSize` 5 MB. Its idle copy states both bounds **and** that
_"the original is served as uploaded — there are no generated thumbnails"_, which
is why a 5 MB hero is a real cost to the storefront rather than a formality.

**`alt_text` is required by the API**, so the dropzone does not upload straight
through: dropping files opens a compact _"describe these images"_ step, one
`TextInput` per file, and uploads on confirm. Uploading first and demanding alt
text afterwards would leave a row on the server that the form still calls
invalid.

Each image is a card: preview · `alt_text` (`TextInput`) · `variant`
(`Select`, optional — this product's variants only) · drag handle for
`display_order`.

**`is_primary` is a `Radio` across the set, not a `Switch` per card.** Exactly
one image is primary; a radio group says that and a row of switches invites two.

**There is no Replace.** The file is immutable — `PATCH /images/<id>/` is
metadata only. The controls are **Remove** and **Upload**, and the section says
so.

**Deleting the last image of a published product** returns
`INVENTORY_PRODUCT_PUBLISH_BLOCKED` — which reads like a publish failure. The
dialog says what it means: _"A published product needs at least one image.
Removing this one would leave none."_

### 2f. Related

Table of links · modal to add. Two fields, no sections:

- `to_product` — `Select searchable`, **excluding this product** (a self-link is
  `INVENTORY_RELATED_SELF_LINK`; excluding it from the options prevents the
  error rather than reporting it).
- `relation` — `SegmentedControl`, two options, default `similar`. Two options is
  a segmented control, never a select (§3).

Unlink is **admin-available**, not superadmin-gated — and it takes the
**link's** id from `related[].link_id`, not the product's.

---

## 3. Order placement · `/orders/new`

`FormWrapper` + `FormShell` (**no `steps`**) · `submitLabel="Place order"`.

> **Deliberately not a stepper**, even though the fields are sequential in the
> operator's experience — who → what → where. This form is filled **while the
> customer is talking**, and a caller remembering a second item after the address
> is the normal case, not an edge one. A stepper would make going back a
> navigation. One page, three titled sections, any order.

**Most fields are required, so only the optional ones are marked** (§1) — the
inverse of the `/new` product form, and the rule working in both directions.

### Who it's for

- `customer` — `Select searchable`, **server-searched**: the list is paginated
  with `?q=` over name, email and phone, so `searchValue` is controlled and
  debounced. Not a client-side filter over a fetched page — the shop will have
  more customers than one page.
- On selection, a read-only line: **name · email · phone**, so the operator can
  read it back to the caller and catch the wrong Sita before the order exists.
- `channel` — `SegmentedControl`, two options: **Phone · Walk-in**. `online` is
  simply absent; it is checkout-only and a disabled third option would ask a
  question with no answer.

### What they're buying

A read-only `Table` of chosen rows plus an **Add item** action in the section's
`action` slot, with the row count beside it.

Rows: product · variant suffix · unit price · `quantity` (inline `NumberInput`
`min={1} max={20}`) · line total · remove. A live **subtotal** sits under the
table. Empty state: _"No items yet — add the first."_

> **The variant picker has to be two-step, and the contract is why.**
> `GET /products/?q=` searches name **or variant SKU** but returns
> `ProductAdminRow`, which carries **no variants** — only `variant_count`. The
> variants live on `GET /products/<id>/`. So there is no single control that
> picks a variant, and pretending otherwise would mean fetching a detail per
> search result.
>
> The **Add item** modal does it honestly: search a product → pick a variant from
> that product's detail (each option showing suffix, price and stock on hand) →
> set the quantity. Three controls, one purpose, and the table stays readable.

`quantity` is clamped **1–20** in the control, because
`ORDERS_CART_QUANTITY_INVALID` is otherwise the way the operator finds out.

### Where it goes

`description` on the section: _"Typed from what the caller says. The customer's
saved addresses are deliberately not used for a staff-placed order."_ — because
an operator who knows the customer has an address book will otherwise hunt for
the button.

| Order | Field                      | Control                                                                     |
| ----- | -------------------------- | --------------------------------------------------------------------------- |
| 1     | `recipient_name` · `phone` | paired — `TextInput` · `TextInput inputMode="tel"` placeholder `98XXXXXXXX` |
| 2     | `street`                   | `TextInput`, full width                                                     |
| 3     | `city` · `district`        | paired `TextInput`                                                          |
| 4     | `landmark`                 | `TextInput` — _"Optional. A shop, temple or junction the rider will know."_ |
| 5     | `label`                    | `TextInput`, **narrow** — _"Optional."_ placeholder `Home`                  |

**`landmark` is not filler.** Street addressing is weak across much of Nepal and
a landmark is frequently how a delivery actually completes — so it sits above
`label`, which is bookkeeping.

### Anything else

`customer_note` — `Textarea autosize`, optional.

### Failure

`ORDERS_CHECKOUT_STOCK_INSUFFICIENT` (409) carries `details.sku`. The offending
row is flagged **in the items table**, and the message says the thing that is not
obvious: **nothing was placed.** An operator who thinks a partial order exists
will place a second one.

`ORDERS_PLACE_ITEMS_INVALID` carries `details.variant`; `NOT_FOUND` means the
customer id is unknown — surfaced on the customer field, not as a page error.

---

## 4. Company · `/company`

`Tabs` — **Profile · Opening hours** — two panels, two endpoints, **two
`FormWrapper`s**, one save each. Two parallel categories is a tab set (§7), and
it keeps one primary action in view at a time.

### 4a. Profile

| Section              | Fields                                                                  | Controls                                                                              |
| -------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Identity**         | `name` · `tagline` · `description`                                      | `TextInput` required · `TextInput` · `Textarea autosize minRows={4}`                  |
| **Logos and hero**   | `logo_light` · `logo_dark` · `hero_image`                               | three upload slots with current previews                                              |
| **Contact**          | `contact_email` · `support_email` · `phone_primary` · `phone_secondary` | two paired rows — `TextInput type="email"` · `TextInput inputMode="tel"`              |
| **Finding the shop** | `address` · `latitude` · `longitude` · `traffic_note`                   | `Textarea autosize minRows={2}` · paired `NumberInput decimalScale={6}` · `TextInput` |
| **Social**           | `facebook_url` · `instagram_url` · `tiktok_url`                         | three `TextInput type="url"`, all optional                                            |
| **Registration**     | `pan_number`                                                            | `TextInput`, **narrow**                                                               |

> ### The two logo fields are named the opposite of how they read
>
> `company` §4: _"`logo_light` is for dark backgrounds, `logo_dark` for light
> ones."_ A field labelled with its own key would have somebody upload the pair
> the wrong way round, and it would only show up on the live storefront.
>
> So the labels are the **use**, not the key:
> **"Logo for dark backgrounds"** (`logo_light`) and **"Logo for light
> backgrounds"** (`logo_dark`). Each preview sits on the ground it is _for_ —
> the dark-background logo previewed on ink — so the choice is verified by
> looking.

- Section `description`: **"Logos up to 2 MB, hero up to 5 MB. An image can be
  replaced but not removed."** Two different limits on one screen is exactly the
  kind of thing that gets discovered by a rejection.
- **No remove control** on any of the three. `null` is rejected and no delete
  endpoint exists.
- The preview URL is cache-busted with the profile's `updated_at`, because a
  replaced image **keeps its path** and the browser would otherwise show the old
  one.
- `latitude` / `longitude` — `description`: _"From Google Maps: right-click the
  shop, then copy the pair."_ That is how the value is actually obtained, and
  nobody types a six-decimal coordinate from memory.
- `traffic_note` — _"Parking, which lane to use, which side of the building."_
  The field name says nothing; the examples say all of it.
- **Registration is its own section, last, with `description` "Never shown
  publicly."** It is the one genuinely sensitive field on the form, and
  highest-risk-last is the rule (`DESIGN.md` Layer 2). `pan_number` is **narrow**
  — it is nine digits. The contract documents **no format validation**
  (open question 20), so there is no client-side pattern either: guessing one
  would reject a valid PAN.

**Dirty tracking compares against the response, not against what was typed.**
Text is Unicode-normalised server-side, so accented or Devanagari input can come
back byte-different and read as an unsaved change that cannot be saved away.

### 4b. Opening hours

One `FormWrapper` over a seven-row `Table`: **Day · Closed · Opens · Closes.**

- Rows in **Monday-first order**, labelled by name. **`weekday` is never shown
  as a number** — `0` = Monday is a Python convention, and a column of integers
  is an invitation to get the week one day out.
- `is_closed` — `Switch` per row. When on, both `TimeInput`s are **disabled and
  cleared** (conditional off `form.values`, §6) — the API nulls them anyway, and
  a closed day with times still in the boxes is a lie on screen.
- `opens_at` / `closes_at` — `TimeInput`, narrow.

**Section `action`: "Copy Monday to Tuesday–Friday."** A single-vendor shop
almost always has one weekday schedule, so this is the largest single effort
reduction on the form: four rows filled by one press, still editable after.

Zod per row: an open day needs **both** times, and `closes_at` **after**
`opens_at`. The message names the day — _"Sunday closes before it opens."_ —
matching `COMPANY_HOURS_INVALID`, which also names the weekday, so a server
rejection binds to the same row.

The save is labelled **"Save the week"**, because the `PUT` replaces all seven
rows and there is no per-day update.

**A line under the table:** _"`is_open_now` on the storefront follows this
schedule against Nepal time. There is no holiday calendar, so a festival closure
will still read as open."_ — open question 19, and the operator should not
discover it from a customer.

---

## 5. Checklist

| Gate                           | Where it was earned                                                                                                                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every field necessary          | `product_type`, `stock_cached`, `availability`, `value_number`, `display_order` are all derived and **absent** from forms                                |
| Real `label` on every input    | Mantine `label` throughout; the two logo fields labelled by **use**, not by key                                                                          |
| Placeholders are examples      | `ASUS ROG Zephyrus G14 (2024)` · `98XXXXXXXX` · `16GB / 1TB / Eclipse Grey` · `Home`                                                                     |
| Most fillable control          | `SegmentedControl` for two options · `TagsInput` for bounded tags · `Radio` for one-of-set primary · `TimeInput` · `Dropzone` · server-searched `Select` |
| Narrow fields for short values | `release_year` · `warranty_months` · `pan_number` · `label` · times                                                                                      |
| Paired short fields            | name+phone · city+district · the three prices · lat+long · the two emails                                                                                |
| Right disclosure               | `Tabs` for the product editor and `/company` · `Accordion` for spec groups · modal for a variant · **no stepper anywhere**                               |
| Validation timing              | Zod on blur via `FormWrapper`; the spec duplicate check as-typed because the payload is in hand                                                          |
| Never loses data               | `FormWrapper` preserves values on failure; nothing calls `reset`                                                                                         |
| Mark the minority              | `/new` marks none _(all required)_; `/orders/new` marks only the optional                                                                                |
| Single-column responsive       | every pair is a `SimpleGrid`/`Group` that collapses at `base`                                                                                            |
| Engine                         | `FormWrapper` / `FormShell` / `FormSection` only — no `useForm`, no `@mantine/*` import                                                                  |

**One thing removed:** the "Replace image" control on both the product gallery
and the company profile. The file is immutable in one and unclearable in the
other, so a Replace button would have been a lie in two places at once.
