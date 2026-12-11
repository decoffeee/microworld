# Home category tabs — Tuned Requirements

> Format: mint-module-builder v1
> Generated: 2026-12-12
> Contract: `apps/mwi-admin/docs/api-contracts/content.md` (backend content 1.4.0)

## Project Overview

The storefront home page has a "Browse based on categories" section: a row of
tabs and, below it, a rail of the selected tab's products. Today the tabs are
hard-coded in `apps/mwi-web` (11 Apple tabs with emoji icons; 4 of them scoped
to a category plus `brands=apple`, 7 with no category at all). Backend content
1.4.0 adds **home Browse sections**: staff pin up to 12 categories, each with an
optional heading, a published flag and a position, and the public read returns
each one with its top 16 products. This work gives staff a page in `mwi-admin`
to manage those pins, and makes the storefront section read them instead of its
built-in list.

**Decided (Round 1):** the contract is used as-is. There is no brand narrowing
and no icon: a tab shows the category's own image and the heading, and its rail
shows every brand in the category (subcategories included), ranked by the
backend (featured → 30-day page views → newest). An Apple-only tab is made by
pinning an Apple subcategory created in Taxonomy (e.g. Laptops › MacBook).

---

## Module Breakdown

| #   | Module                          | Type              | Route                | Template / Approach                                         | Depends on | Parallel-safe? |
| --- | ------------------------------- | ----------------- | -------------------- | ----------------------------------------------------------- | ---------- | -------------- |
| 1   | Home browse (`mwi-admin`)       | `[CONTAINED]`     | `/storefront/browse` | `ModalTableShell`, client mode, the hero module's pattern   | —          | inline         |
| 2   | Home Browse section (`mwi-web`) | `[NOT_CONTAINED]` | `/` (home section)   | Edit of `modules/home/sections/category` + content data API | —          | inline         |

Two apps, one module each, no shared code (the apps share none by design).
Both are built inline: #1 is one `[CONTAINED]` row (a lone builder is never
dispatched) and #2 is an edit to an existing module.

---

## Reuse Map

### Must reuse

| Asset                                                 | Path                                                   | Used for                                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| The hero module (pattern to mirror, file for file)    | `apps/mwi-admin/modules/storefront/hero/`              | Shell setup, context seam, header count + Add, ↑/↓, row actions, refusal hand-off to form |
| `MoveButtons`                                         | `apps/mwi-admin/components/move-buttons`               | ↑/↓ cell                                                                                  |
| `useMovePosition`                                     | `apps/mwi-admin/lib/positions.ts`                      | One PATCH per moved row, tie renumbering                                                  |
| `LiveState` (+ per-row `notShownReason`)              | `apps/mwi-admin/components/live-state`                 | Storefront column: Draft / Live / Not shown (red, reason in tooltip)                      |
| `listParams`, `toQuery`, `MAX_PAGE_SIZE`              | `apps/mwi-admin/lib/pagination.ts`                     | The admin list request                                                                    |
| `fieldMessages`, `ApiErrorDetails`                    | `apps/mwi-admin/lib/types`                             | Error details per field                                                                   |
| `useCategoryTree`, `useDepartments`, `Category`       | `apps/mwi-admin/modules/catalogue/taxonomy` (barrel)   | The category picker's options (one cache entry with Taxonomy)                             |
| `createQueryKeys`, `useAppMutation`, `RowActionsMenu` | `@peppermint/admin`                                    | Keys, publish/unpin mutations, row menu                                                   |
| `listAll`, `FIXTURES_ENABLED`, `fixtureDelay`         | `apps/mwi-web/lib/api.ts`, `apps/mwi-web/lib/mode.ts`  | The public read                                                                           |
| `contentKeys`, `CONTENT_STALE_MS` pattern             | `apps/mwi-web/modules/content/content.{keys,hooks}.ts` | Key + caching of the new read                                                             |
| `ProductCard` type, `toCardProducts`                  | `apps/mwi-web/modules/catalogue`                       | Section products → the rail's `Product` shape                                             |
| `mediaUrl`                                            | `apps/mwi-web/lib/media.ts`                            | The category `image_url` (root-relative) → absolute                                       |
| `ProductCard`, `Reveal`, `Section`, `SectionHeading`  | `apps/mwi-web/components/`                             | The rail and the section frame (unchanged)                                                |

### Must not rebuild

- The section's tab grid and rail markup and `category.module.css` — kept, fed by new data.
- A second category list query in the admin — read the taxonomy's.
- The product ranking — it is the backend's; the storefront does not re-sort.

### Build sequence

- Independent: #1 and #2 touch different apps and share nothing; built inline one after the other.

---

## Module: Home browse `[CONTAINED]` (mwi-admin)

**Type**: `[CONTAINED]`
**Route**: `/storefront/browse` — `app/(admin)/storefront/browse/page.tsx` → `ModuleHomeBrowse`
**Folder**: `modules/storefront/home-browse/`
**Description**: The categories pinned to the storefront home's "Browse" tabs, in order, with whether shoppers see each one.
**Nav**: Storefront group, after "Home hero": "Home browse", `/storefront/browse`. Command palette destination "Home browse".

### Entity: HomeSectionAdmin

| Field        | Type                                                             | Required | Constraints              | Notes                                        |
| ------------ | ---------------------------------------------------------------- | -------- | ------------------------ | -------------------------------------------- |
| id           | string (UUID)                                                    | yes      | server                   | —                                            |
| category     | `{ id: string; name: string; slug: string; is_active: boolean }` | yes      | one section per category | —                                            |
| is_visible   | boolean                                                          | yes      | server                   | category active ∧ department active          |
| heading      | string                                                           | yes      | ≤ 80, trimmed            | `""` = the storefront uses the category name |
| position     | number                                                           | yes      | 0–1,000,000              | never in the form                            |
| is_published | boolean                                                          | yes      | —                        | —                                            |
| created_at   | string (ISO)                                                     | yes      | server                   | —                                            |
| updated_at   | string (ISO)                                                     | yes      | server                   | —                                            |

Derived, client-side: **`listed`** — whether the section's id is in
`GET /content/public/home-sections/` (one read per load; the public surface
ignores the staff token). `undefined` while that read is pending or failed.

### List Page

**Tabs**: none (≤ 12 rows, no filter on the endpoint).

**Toolbar**: hidden (`hideToolbar`, client mode), as the hero — no search, so ↑/↓ always act on the full list.
**Header right**: `n / 12` (mono, dimmed) and **"Pin category"** (`aria-disabled` + tooltip at 12: "The home page holds 12 Browse sections. Unpin one to add another.").

**Columns** (no column sortable — the order is the data)

| Accessor      | Title      | Render                                                                                                                                                                                                                                                   |
| ------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| position      | Order      | `MoveButtons` (↑/↓), `itemLabel` = category name                                                                                                                                                                                                         |
| category.name | Category   | Category name, with its path below (dimmed xs: "Department › Parent"), from the taxonomy tree; "inactive" dimmed tag when `!category.is_active`                                                                                                          |
| heading       | Tab label  | `heading`, or dimmed "Uses the category name" when `""`                                                                                                                                                                                                  |
| state         | Storefront | `LiveState` with `is_live = is_published`, `visible = is_visible && listed !== false`; per-row `notShownReason`: `!is_visible` → "The category or its department is inactive."; `listed === false` → "The category has no product the storefront lists." |
| updated_at    | Updated    | Nepal-time stamp (`formatNepalStamp` pattern)                                                                                                                                                                                                            |
| \_\_actions   | —          | Row menu: Edit · Publish/Unpublish · Unpin… (confirm, red)                                                                                                                                                                                               |

`LiveState` tones are the app's: Draft = ink, Live = gray, Not shown = red.

### API

**List response:** `data: HomeSectionAdmin[]`, `meta.count` → `{ rows, total }`; `?page_size=100` (maximum, so an overshoot of the unlocked cap shows).
**Filtering**: client-side; none offered.
**Public read** (for `listed`): `GET /content/public/home-sections/` → `HomeSectionPublic[]`, only `id` used.

### Form `[CONTAINED]` — modal "Pin a category" / "Edit tab"

**Fields in order:**

1. `category` — `Select`, searchable, grouped by department, option label = path ("Audio › Headphones › Wireless Earbuds"), "(inactive)" suffix on an inactive category or one under an inactive department; categories pinned by **another** section disabled with "— already pinned" — "Category" — required. Helper: "Products from its subcategories show too."
2. `heading` — `TextInput`, counter `n / 80` — "Tab label" — optional. Placeholder: the chosen category's name. Helper: "Shown on the home tab. Leave empty to use the category name."
3. `is_published` — `Switch` — "Published" — default off. Description: "Off keeps it a draft the storefront never shows."

Submit: "Save" (`size="xs"`, right-aligned), as the hero form.

**Validation (Zod):**

- `category`: non-empty — "Choose a category."
- `heading`: trimmed, ≤ 80 — "Keep the label to 80 characters."

### Relationships

| Field    | References                                         | Type       |
| -------- | -------------------------------------------------- | ---------- |
| category | taxonomy categories (`useCategoryTree`, inventory) | select-one |

### UI States

| State             | Trigger                       | UI behavior                                                                               |
| ----------------- | ----------------------------- | ----------------------------------------------------------------------------------------- |
| Loading           | list in flight                | shell table skeleton                                                                      |
| Empty             | no sections                   | shell empty state; description says the home section is hidden until a category is pinned |
| Success           | rows                          | table; Storefront column shows Live until the public read says otherwise                  |
| Request-failed    | list fails                    | shell error state with Retry                                                              |
| Public read fails | `public/home-sections/` fails | `listed` stays `undefined`: no "no products" reasons shown; nothing else changes          |
| Pending mutation  | save / publish / unpin / move | modal Save loading; ↑/↓ wait on `movePending`; row menu notifies                          |
| Cap reached       | `total >= 12`                 | "Pin category" `aria-disabled` + tooltip                                                  |
| Permission-denied | —                             | N/A — admin and superadmin may both do everything here                                    |

### Error → UI Behavior

| `error.code`                            | UI does                                                                                  | Source                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------- |
| `VALIDATION_ERROR`                      | inline per field from `details` (`heading`, `category`)                                  | `api-contracts/content.md` |
| `CONTENT_HOME_SECTION_CATEGORY_INVALID` | inline on Category: "That category no longer exists. Choose another."; reload categories | same                       |
| `CONTENT_HOME_SECTION_CATEGORY_TAKEN`   | inline on Category: "Already pinned — edit that tab instead."; reload list               | same                       |
| `CONTENT_HOME_SECTIONS_FULL`            | notification (cap sentence), never inline; reload list                                   | same                       |
| `NOT_FOUND`                             | notification "That tab was removed in the meantime."; reload list                        | same                       |
| `RATE_LIMIT_EXCEEDED`, network          | notification (server message or "That could not be saved.")                              | same                       |

Refusals reach the form as in the hero: create/edit wrappers keep `{ code, details, submitted }` and a field shows its message only while it still holds the submitted value.

### Field → API Mapping

| Form field     | DTO field      | Type    | Required | Notes                                          |
| -------------- | -------------- | ------- | -------- | ---------------------------------------------- |
| `category`     | `category`     | string  | yes      | category id                                    |
| `heading`      | `heading`      | string  | no       | trimmed; `""` clears (never `null`)            |
| `is_published` | `is_published` | boolean | no       | —                                              |
| —              | `position`     | number  | —        | never sent on create (appends); ↑/↓ PATCH only |

### Permissions

- **Allowed roles:** admin and superadmin (`content.home_section.*`, staff token).
- **Denied behavior:** none in the UI; a 403 (`is_staff` off) falls to the app's global handling.

### Post-success Navigation

- **On create / edit:** modal closes, list refetches, notification ("Category pinned." / "Tab saved.").
- **Publish / Unpublish:** "Tab published." / "Tab unpublished."
- **On unpin:** confirm "Unpin “{name}”?" — "It leaves the home tabs. The category and its products are not touched." — buttons "Keep it" / "Unpin"; then "Category unpinned."

---

## Module: Home Browse section `[NOT_CONTAINED]` (mwi-web)

**Type**: `[NOT_CONTAINED]` — an edit to an existing home section
**Route**: `/` — `modules/home/sections/category/index.tsx` (`HomeCategory`)
**Description**: The home page's "Browse based on categories" tabs, now the staff-pinned sections.

### Page Content `[NOT_CONTAINED]`

- **Data:** `GET /content/public/home-sections/` → `HomeSectionPublic[]`
  (`{ id, heading, category: { id, name, slug, image_url? }, products: ProductCard[] }`),
  via `fetchHomeSections` in `modules/content/content.api.ts` and `useHomeSections`
  in `content.hooks.ts` (key `contentKeys.homeSections()`, stale/gc 1 hour like the
  hero). Fixtures mode answers `[]`.
- **Tabs:** one per section, in response order. Image = `mediaUrl(category.image_url)`;
  no image → a Phosphor icon (`SquaresFourIcon`, from `@peppermint/ui/icons`) in the
  same frame. Label = `heading` (never blank). The first tab is selected on load;
  a selected id that disappears after a refetch falls back to the first.
- **Tabs are buttons:** `UnstyledButton` with `aria-pressed`, so they're keyboard reachable (the current `Box onClick` is not).
- **Rail:** the selected section's `products` through `toCardProducts`, same grid
  and `ProductCard` as today. No extra request on tab switch.
- **"See all":** a link under the rail, "See all {category.name}" →
  `/explore?category={category.slug}`.
- The hard-coded `CATEGORIES` list, its emoji icons, the `APPLE` brand scope and
  `useCategoryProducts` in `modules/home/api/products.ts` are removed.

### UI States

| State   | Trigger        | UI behavior                                                                    |
| ------- | -------------- | ------------------------------------------------------------------------------ |
| Loading | read in flight | tab skeletons + `ProductCard isLoading` rail (as today)                        |
| Empty   | `[]`           | the whole section is not rendered                                              |
| Error   | read fails     | the whole section is not rendered (the home page goes on); React Query retries |
| Success | ≥ 1 section    | tabs + rail + "See all"                                                        |

### Error → UI Behavior

| `error.code`          | UI does                                 | Source                     |
| --------------------- | --------------------------------------- | -------------------------- |
| `RATE_LIMIT_EXCEEDED` | keep the last rows (cache); else hidden | `api-contracts/content.md` |

### Docs to close

- `apps/mwi-web/pending-integration.md` item 5 (home tabs, D2): resolved by this work.
- `apps/mwi-web/updates-backend.md` "Categories for the home category tabs": resolved — staff pin categories.

---

## Dev data (after the build)

On the dev backend, pin and publish Laptops, Smartphones, Tablets and Wireless
Earbuds with blank headings (confirmed in Round 2). Dev data only; each write is audited.
