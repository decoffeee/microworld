# mwi-admin rebuild — Tuned Requirements

> Format: mint-module-builder v1
> Generated: 2026-12-10 · Backend: 0.4.0 + Unreleased (`.backend` `5a2e002`)
> Decisions: two `/new-module` rounds with the owner, 2026-12-09/10 (recorded in
> `.todo/mwi-admin-rebuild-todo.md`). Contract authority: `docs/api-contracts/*.md`
> (re-synced 2026-12-10) — this document cites them; it does not restate field
> limits that live there.

## Project Overview

The Microworld staff console, cut down to what the store actually runs over
WhatsApp: **a catalogue builder** (structure, products, stock), **the storefront's
editorial surfaces** (home hero, collections, FAQ, blog, policy pages),
**campaign deals**, the company profile, and the platform screens a small team
needs (sign-in, security, staff accounts, audit log, backups). Everything the
storefront plan ignored — orders, customers, reviews, cart, checkout, coupons,
notifications — is out, and the policy registry goes with it.

---

## Module Breakdown

| #   | Module           | Type              | Route                                                  | Template / Approach                                      | Depends on | Parallel-safe?  |
| --- | ---------------- | ----------------- | ------------------------------------------------------ | -------------------------------------------------------- | ---------- | --------------- |
| 0   | Removals         | —                 | —                                                      | `/remove-module` ×4: orders, customers, reviews, policy  | —          | inline, first   |
| S   | Shared assets    | —                 | —                                                      | see Reuse Map → "Build in wave 0"                        | 0          | inline, first   |
| 1   | Hero             | `[CONTAINED]`     | `/storefront/hero`                                     | `ModalTableShell`                                        | S          | yes (wave 1)    |
| 2   | FAQ              | `[CONTAINED]`     | `/storefront/faq`                                      | `ModalTableShell`                                        | S          | yes (wave 1)    |
| 3   | Collections      | `[MULTI_PAGE]`    | `/storefront/collections` ·`/new` ·`/[id]`             | `DataTableShell` + `FormWrapper` + `FormShell`           | S          | yes (wave 1)    |
| 4   | Blog             | `[MULTI_PAGE]`    | `/storefront/blog` ·`/new` ·`/[id]`                    | `DataTableShell` + `FormWrapper` + `FormShell`           | S          | yes (wave 1)    |
| 5   | Policy pages     | `[MULTI_PAGE]`    | `/storefront/pages` ·`/new` ·`/[id]`                   | `DataTableShell` + `FormWrapper` + `FormShell`           | S          | yes (wave 1)    |
| 6   | Campaigns        | `[MULTI_PAGE]`    | `/campaigns` ·`/[id]`                                  | `DataTableShell` + create modal (`FormWrapper`) + detail | S          | yes (wave 1)    |
| 7   | Backups          | `[CONTAINED]`     | `/backups` — superadmin only                           | `DataTableShell`, one header action, no form             | S          | yes (wave 1)    |
| 8   | Auth + Security  | `[CUSTOM]`        | `/sign-in` `/mfa-enroll` `/reset-password` `/security` | existing modules, updated                                | S          | inline (wave 2) |
| 9   | Structure        | `[CUSTOM]`        | `/catalogue`                                           | existing module, updated                                 | S          | yes (wave 1b)   |
| 10  | Products         | `[MULTI_PAGE]`    | `/catalogue/products` ·`/new` ·`/[id]`                 | existing module, updated                                 | S          | yes (wave 1b)   |
| 11  | Stock            | `[MULTI_PAGE]`    | `/catalogue/stock` ·`/[variantId]`                     | existing module, updated                                 | S          | yes (wave 1b)   |
| 12  | Company          | `[CUSTOM]`        | `/company`                                             | existing module, updated                                 | S          | yes (wave 1b)   |
| 13  | Accounts + Audit | `[MULTI_PAGE]`    | `/accounts` ·`/[id]`, `/audit` ·`/[id]`                | existing modules, updated                                | 8          | inline (wave 2) |
| 14  | Overview         | `[NOT_CONTAINED]` | `/`                                                    | rewrite — catalogue health                               | 1–12       | inline (wave 3) |
| 15  | Chrome           | —                 | —                                                      | nav rail, command palette, `app/` re-exports, AI maps    | all        | inline (wave 3) |

**Type key:** `[CONTAINED]` ModalTableShell, single route · `[MULTI_PAGE]`
DataTableShell + FormWrapper + FormShell · `[NOT_CONTAINED]` plain page ·
`[CUSTOM]` the existing bespoke modules (Auth, Security, Structure, Company were
`[CUSTOM]` from the first build; their reasons stand in their own `docs/AI.md`).

**Folders.** New editorial modules nest under a group barrel, like `catalogue/`:
`modules/storefront/{hero,faq,collections,blog,pages}` + `modules/storefront/index.ts`.
`modules/campaigns/` and `modules/backups/` are top-level.

**Navigation (final rail).**

```
—            Overview
Catalogue    Products · Stock · Structure
Storefront   Home hero · Collections · FAQ · Blog · Pages
Promotions   Campaigns
Store        Company profile
Platform     Accounts (superadmin) · Audit log · Backups (superadmin) · Security
```

---

## Reuse Map

### Must reuse

| Asset                                   | Path                                                                                                                                                         | Used for                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Axios instance + `getApiErrorMessage`   | `lib/api.ts`                                                                                                                                                 | every `*.api.ts`                                              |
| Pagination helpers                      | `lib/pagination.ts`                                                                                                                                          | every paginated list; out-of-range page → empty               |
| Nepal-time + BS formatting              | `lib/bs.ts`, `lib/format.ts`                                                                                                                                 | windows, dates, `_bs` twins                                   |
| Money formatting                        | `lib/money.ts`                                                                                                                                               | prices, deal prices, display price                            |
| Superadmin gate                         | `lib/superadmin.ts` (`useCanUse`) + regenerated config                                                                                                       | backups, accounts, structural deletes                         |
| Authenticated image                     | `components/authed-image/`                                                                                                                                   | every staff image preview (drafts, covers, collection images) |
| Bit-language voices, `Pill`, `StatTile` | `components/bit-type`, `components/pill`, `components/stat-tile`                                                                                             | headings, status words, overview tiles                        |
| Framework primitives                    | `@peppermint/admin` (`createQueryKeys`, `useAppMutation`, `statusColumn`, `dateColumn`, `rowActionsColumn`, `openReasonConfirmModal`, `ModuleErrorBoundary`) | all modules                                                   |
| Status tone maps                        | pattern in `modules/catalogue/products/products.constants.ts` + `products.columns.tsx`                                                                       | every state badge                                             |

### Build in wave 0 (shared, inline, before any builder starts)

| Asset                      | Path                                                                                             | What                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `toApiPath()`              | `lib/media.ts` (new)                                                                             | Media URLs from the API are root-relative and already carry `/api/v1` and `?v=`. Strips the `/api/v1` prefix (the client's `baseURL` has it), keeps the query. Fixes the doubled-prefix bug in company + brands.                                                                                                                                                         |
| `AuthedImage` retry        | `components/authed-image/`                                                                       | A stale token on a media stream answers **404, not 401** (content + inventory digests). On 404, refresh once through the auth store and retry. Accepts the raw API URL (calls `toApiPath`), optional `?w=` for product images.                                                                                                                                           |
| `MediaSlot`                | `components/media-slot/` (moved from `modules/company/components/media-slot`)                    | Preview + upload (JPEG/PNG/WEBP ≤ 5 MB, client-checked) + **remove** (`null`). Props: label, current url, guidance line, onUpload(file), onRemove. One file per request.                                                                                                                                                                                                 |
| `SlugField`                | `components/slug-field/` (one copy; the products and taxonomy copies are deleted and re-pointed) | Derives from a source field until edited; `^[a-z0-9]+(-[a-z0-9]+)*$`; `published` prop → on change, inline warning "The old link will stop working" and a confirm on save.                                                                                                                                                                                               |
| `MarkdownField`            | `components/markdown-field/`                                                                     | `Tabs` Write / Preview. Write = monospace autosize `Textarea` with counter (`n / max`) and "Markdown · no HTML" hint. Preview = `react-markdown` + `remark-gfm`, raw HTML off (same as `apps/mwi-web/components/Markdown`). Client check: refuse `<` tag-like input with the server's sentence. **New deps: `react-markdown`, `remark-gfm` (same versions as mwi-web).** |
| `ProductPicker`            | `components/product-picker/`                                                                     | Debounced searchable `Select` over `GET inventory/products/?q=` (≥ 2 chars). Option shows name, status, price range. Value = product id. Replaces `orders.searchProducts`.                                                                                                                                                                                               |
| `VariantPicker`            | `components/variant-picker/`                                                                     | Debounced searchable `Select` over `GET inventory/variants/?q=&active=true`. Option: product name + suffix, SKU, price, "default" mark. Returns the whole row (needs `price`, `is_default`).                                                                                                                                                                             |
| `MoveButtons`              | `components/move-buttons/`                                                                       | ↑/↓ `ActionIcon`s with `aria-label`s; disabled at the ends and while a move is pending. Used by hero, FAQ, collections list.                                                                                                                                                                                                                                             |
| `useSwapPositions`         | `lib/positions.ts`                                                                               | Given a row and its neighbour, PATCHes both `position`s (2 requests, sequential), invalidates the list. If neighbours share a position (ties are legal), first renumbers the pair from the list order.                                                                                                                                                                   |
| `WindowFields`             | `components/window-fields/`                                                                      | `shows_from` / `shows_until` (`DateTimePicker`, both optional, clearable to `null`, until > from), **sent with `+05:45`**, BS twin shown under each. Hero + collections.                                                                                                                                                                                                 |
| `LiveState`                | `components/live-state/`                                                                         | Derives and renders the editorial state word from `{is_published, is_live, shows_from, shows_until, visible}`: Draft · Scheduled · Live · Ended · Not shown. Hero + collections (+ overview).                                                                                                                                                                            |
| Regenerated superadmin set | `config/superadmin.generated.ts`                                                                 | `pnpm --filter mwi-admin generate:superadmin` against the new `registry_export.json` (23 keys).                                                                                                                                                                                                                                                                          |

### Must not rebuild

- `AuthedImage`, `StatTile`, the bit-type voices, `Pill` — extend, never fork.
- The product search/variant lookup in `modules/orders` — it is deleted with orders; `ProductPicker`/`VariantPicker` replace it.
- A second slug field, a second image slot, a second Markdown renderer.
- `authStore` — no `persist`, no second store.

### Build sequence

- **Wave 0 (inline):** removals → shared assets → `pnpm install` deps → regen superadmin.
- **Wave 1 (parallel, one `module-builder` each):** Hero, FAQ, Collections, Blog, Pages, Campaigns, Backups.
- **Wave 1b (parallel, one `module-builder` each, same message as wave 1):** Structure, Products, Stock, Company — each edits only its own folder.
- **Wave 2 (inline):** Auth + Security (they share `modules/core/auth` constants), then Accounts + Audit (consume the new `AccountAdmin`/event types).
- **Wave 3 (inline):** Overview, nav rail, command palette, `app/` re-exports, `docs/AI.md` maps.

---

## Cross-cutting rules (every module)

- **Status words, never colour alone.** Badges carry the word, through
  `StatusBadge` + a `StatusToneMap`. Tones follow the app's existing convention
  (`products.constants.ts`): **ink** = needs your attention (Draft, Paused),
  **gray** = settled (Live, Published, Scheduled, Ended), **red** = bad news — a
  failed backup, a dead deal, a live collection or slide the storefront is not
  showing. `LiveState` / `LIVE_STATE_TONES` is the shared vocabulary for hero and
  collections.
- **Dates.** Display Nepal time with the BS twin (`*_bs`). Send content/promotions
  datetimes with an explicit `+05:45`.
- **Text normalisation.** Compare dirty state against the server response, not
  what was typed (content, company).
- **Slug conflicts** in content are `409 CONTENT_*_SLUG_TAKEN` → inline error on the
  slug field. Inventory's are `VALIDATION_ERROR`. Do not share a handler.
- **Global errors** (`_conventions.md`): `AUTH_PASSWORD_CHANGE_REQUIRED` /
  `AUTH_MFA_ENROLLMENT_REQUIRED` (403) can answer **any** endpoint → route to the
  matching forced gate (one handler, in `lib/api.ts`/`app-providers`).
  `RATE_LIMIT_EXCEEDED` → notification "Too many requests — wait a minute".
  `BAD_REQUEST`, `MALFORMED_REQUEST`, `UNSUPPORTED_MEDIA_TYPE` → notification with the server message.
- **Every list** has loading (table skeleton), empty (orienting sentence + the
  primary action), request-failed (`getApiErrorMessage` + Retry), and
  pending-mutation states. Module content is wrapped in `ModuleErrorBoundary`.
- **Authority.** Content, campaigns, company, catalogue: `admin` and `superadmin`
  alike. Backups and accounts: superadmin only — hidden from the rail **and**
  refused by the route for an admin (render the existing refusal pattern from
  `modules/accounts/components/accounts-refusal`).
- **Images.** Guidance under each slot: "JPEG, PNG or WEBP, up to 5 MB. Shown
  cropped to fit." plus the shape: collection header ≈ 4:1 (≥ 2400×600), collection
  card ≈ 16:10 (≥ 1600×1000), blog cover ≈ 16:9 (≥ 1600×900) — from the storefront's
  `bannerH` / `featuredImageH` / `cardImageH` tokens. No alt-text field exists; the
  storefront uses the title.

---

## Module 0: Removals

`/remove-module` for **orders, customers, reviews, policy**: their `modules/`
folders, `app/(admin)/{orders,customers,reviews,policy}` routes, nav rows,
command-palette sources (`listOrders`, `listCustomers`), overview consumers
(`overview.hooks.ts` / `overview.constants.ts` imports), and AI-map rows. The
backend intake for those domains is already gone. Audit is **kept** and keeps
rendering orders/customers events as text (owner decision).

---

## Module 1: Hero `[CONTAINED]`

**Route** `/storefront/hero` · **Description** The home page's hero slides: a
product, a YouTube video, a quote, an optional display price, an optional window.
**Contract** `api-contracts/content.md` → Hero slides.

### Entity: HeroSlideAdmin — per digest. Cap **20** slides.

### List Page — no tabs (≤ 20 rows, `?page_size=20` returns all)

| Accessor           | Title       | Icon                | Sortable | Render                                                                                                                                                                     |
| ------------------ | ----------- | ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`         | Order       | `ArrowsDownUpIcon`  | no       | `MoveButtons`                                                                                                                                                              |
| `product.name`     | Product     | `PackageIcon`       | no       | name + link to `/catalogue/products/<id>`                                                                                                                                  |
| `state`            | State       | `PulseIcon`         | no       | `LiveState` (Not shown = live but `is_visible` false → red, tooltip "The product isn't on the storefront: unpublished, or its brand, category or department is inactive.") |
| `quote`            | Quote       | `QuotesIcon`        | no       | one line, truncated                                                                                                                                                        |
| `display_price`    | Shown price | `TagIcon`           | no       | money or "—"                                                                                                                                                               |
| `youtube_video_id` | Video       | `YoutubeLogoIcon`   | no       | link "Watch" to `youtube_url`, or red "Can't read link" when null                                                                                                          |
| window             | Window      | `CalendarBlankIcon` | no       | "from – until" Nepal time, "Always" when both null                                                                                                                         |
| actions            | —           | —                   | —        | Edit · Publish/Unpublish · Delete (confirm)                                                                                                                                |

Header: count `n / 20`; **Add slide** disabled at 20 with the reason.

### Form `[CONTAINED]` (modal)

1. `product` — `ProductPicker` — "Product" — required
2. `youtube_url` — TextInput — "YouTube link" — required; helper lists accepted forms; client regex mirrors the digest's host/path list
3. `quote` — Textarea (counter 300) — "Quote" — required
4. `display_price` — NumberInput (NPR, 2 decimals, > 0) — "Price to show" — optional; helper "Display only. Never charged. The card's real price stays the truth."
5. `shows_from` / `shows_until` — `WindowFields` — optional
6. `is_published` — Switch — "Published" — default off

`position` is never in the form (create appends; reorder via ↑/↓).

### Errors / Permissions / Navigation

Cap reached (server `VALIDATION_ERROR` under `non_field_errors`) → notification. Field errors inline. Admin + superadmin. Create/edit/delete → stay on the list, invalidate.

---

## Module 2: FAQ `[CONTAINED]`

**Route** `/storefront/faq` · **Description** Storefront FAQ items, grouped by
topic on the storefront. **Contract** `content.md` → FAQ. Cap **200**.

### List Page

Tabs: **All** · **Published** (`is_published`) · **Drafts** — filtered client-side
(the list is ≤ 200 and unpaginated in practice: fetch with `page_size=200`). Search `?q=`.

| Accessor       | Title    | Icon                | Render                                            |
| -------------- | -------- | ------------------- | ------------------------------------------------- |
| `position`     | Order    | `ArrowsDownUpIcon`  | `MoveButtons` (disabled while a search/tab is on) |
| `question`     | Question | `QuestionIcon`      | plain, 2-line clamp                               |
| `topic`        | Topic    | `TagIcon`           | plain, "—" when `""`                              |
| `is_published` | State    | `PulseIcon`         | Published / Draft                                 |
| `updated_at`   | Updated  | `CalendarBlankIcon` | `dateColumn`                                      |
| actions        | —        | —                   | Edit · Publish/Unpublish · Delete (confirm)       |

### Form (modal, `size="lg"`)

1. `question` — Textarea (counter 300) — required
2. `answer` — `MarkdownField` (max 10,000) — required
3. `topic` — `Autocomplete` over the distinct topics in the current list — optional; helper "Reuse an existing topic's exact spelling — 'Delivery' and 'delivery' are two groups."
4. `is_published` — Switch — default off

### Behaviour

Admin + superadmin. Stay on list after every mutation. Counter `n / 200`, Add disabled at 200.

---

## Module 3: Collections `[MULTI_PAGE]`

**Routes** `/storefront/collections` · `/new` · `/[id]` · **Description**
Hand-picked product collections: home cards and `/featured/<slug>` pages.
**Contract** `content.md` → Collections, Collection items.

### List Page — tabs: All · Live · Drafts (client-side over the full list; search `?q=`)

| Accessor         | Title      | Icon                | Render                                                                                                          |
| ---------------- | ---------- | ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `position`       | Order      | `ArrowsDownUpIcon`  | `MoveButtons` (disabled while searching)                                                                        |
| `card_image_url` | —          | `ImageIcon`         | `AuthedImage` 48px thumb, placeholder when null                                                                 |
| `card_title`     | Collection | `SquaresFourIcon`   | card title + `label` + `/featured/<slug>` muted                                                                 |
| state            | State      | `PulseIcon`         | `LiveState`; **Not shown** (red) when live and `visible_item_count = 0`                                         |
| items            | Products   | `PackageIcon`       | `visible_item_count / item_count`                                                                               |
| window           | Window     | `CalendarBlankIcon` | as hero                                                                                                         |
| actions          | —          | —                   | Open · Publish/Unpublish · Delete (confirm: "Removes the collection and its images. Products are not touched.") |

Primary action: **New collection** → `/new`.

### Form — `/new` (FormShell, one page, three sections)

- **Names:** `card_title` (80, required) → `label` (40, required, helper "Short name for menus") → `page_title` (150, required) → `slug` (`SlugField` from `card_title`)
- **Words:** `tagline` (200) → `description` (Textarea 2,000, plain text)
- **Look:** `text_color`, `action_color` — `ColorInput` hex, clearable to `""` ("Storefront default")

Create → navigate to `/[id]`. Publishing and the window live on `/[id]` (a new collection has no products or images yet).

### View/Edit Page — `/[id]`

Header: card title, `LiveState`, primary **Publish** / **Unpublish**, quiet Delete.
Sections, top to bottom:

1. **Products** (the primary work): items table — drag to reorder (one `PUT …/items/order/` with every id), name (link to product), product `status` word, `is_visible` ("Hidden on storefront" gray with the same tooltip as hero), remove. **Add product** = `ProductPicker` inline; 409 duplicate → inline "Already in this collection". Count `n / 200`. On `ORDER_INVALID` → refetch and notify "Someone else changed this list — reloaded; try again."
2. **Details** — the `/new` fields, editable, Save (dirty-aware). `SlugField` gets `published={is_published}`.
3. **Schedule** — `WindowFields` + help: "Live when published and inside the window."
4. **Images** — two `MediaSlot`s: Header (≈ 4:1) and Card (≈ 16:10); each upload or remove is its own PATCH.

Errors: `CONTENT_COLLECTION_SLUG_TAKEN` → slug field. Admin + superadmin. Delete → back to list.

---

## Module 4: Blog `[MULTI_PAGE]`

**Routes** `/storefront/blog` · `/new` · `/[id]` · **Contract** `content.md` → Blog.

### List Page — tabs: All · Published · Drafts (client filter on the current page; search `?q=`; server order: never-published drafts first, then newest published)

| Accessor          | Title  | Icon                | Render                                       |
| ----------------- | ------ | ------------------- | -------------------------------------------- |
| `cover_image_url` | —      | `ImageIcon`         | `AuthedImage` thumb                          |
| `title`           | Post   | `ArticleIcon`       | title + `/blog/<slug>` muted                 |
| `author_name`     | Author | `UserIcon`          | plain, "—"                                   |
| state             | State  | `PulseIcon`         | Published (with `published_at` date) / Draft |
| `updated_at`      | Edited | `CalendarBlankIcon` | `dateColumn`                                 |
| actions           | —      | —                   | Open · Publish/Unpublish · Delete (confirm)  |

### Editor — `/new` and `/[id]` (same FormShell page)

Header: title, state, primary **Save**, secondary **Publish/Unpublish** (edit only).

- **Post:** `title` (200, required) → `slug` (`SlugField` from title, 120) → `excerpt` (Textarea 300, helper "Shown on the blog list") → `author_name` (100)
- **Body:** `MarkdownField` (100,000, required)
- **Search engines (collapsed):** `seo_title` (70, counter, placeholder = title) → `seo_description` (160, counter, placeholder = excerpt)
- **Cover** (`/[id]` only): `MediaSlot` ≈ 16:9

Help text by Publish: "The publish date is set the first time and never changes, even if you unpublish." Create → `/[id]`. Errors: `CONTENT_BLOG_SLUG_TAKEN` → slug.

---

## Module 5: Policy pages `[MULTI_PAGE]`

**Routes** `/storefront/pages` · `/new` · `/[id]` · **Contract** `content.md` → Pages.
Identical shape to Blog without cover, excerpt or author.

List columns: `title` (`FileTextIcon`, + `/pages/<slug>` muted) · state (Published/Draft) · `last_updated_at` "Shoppers see" (`CalendarBlankIcon`) · actions. Tabs All · Published · Drafts. Server order by title.

Editor: `title` (200) → `slug` (80) → `body` (`MarkdownField`, 100,000) → SEO section. Note under the body: "Shoppers see 'Last updated' change only when the title or body changes." Errors: `CONTENT_PAGE_SLUG_TAKEN` → slug.

---

## Module 6: Campaigns `[MULTI_PAGE]`

**Routes** `/campaigns` · `/[id]` · **Contract** `api-contracts/promotions.md`
(campaigns + items only). **Description** Time-boxed deals: a deal price per variant,
shown on the storefront with a countdown and an offer code.

### Display state (derived)

`state` from the API, except `draft` + `first_published_at != null` → **Paused**.
Words/tones: Draft (gray) · Paused (outline) · Scheduled (outline) · Live (ink filled) · Ended (gray).

### List Page — tabs map to `?state=`: All · Live · Scheduled · Draft (includes Paused) · Ended; search `?q=` (name or code)

| Accessor     | Title    | Icon                | Render                                            |
| ------------ | -------- | ------------------- | ------------------------------------------------- |
| `name`       | Campaign | `TagIcon`           | name + `code` in `Mono`                           |
| state        | State    | `PulseIcon`         | as above                                          |
| window       | Runs     | `CalendarBlankIcon` | starts – ends, Nepal time; "ends in 2d" when live |
| `item_count` | Deals    | `PackageIcon`       | number                                            |
| actions      | —        | —                   | Open · Delete (only when never published)         |

Primary action **New campaign** → modal.

### Create (modal, `FormWrapper`)

1. `name` (150, required) 2. `code` (3–40, upper-cased as typed, `^[A-Z0-9]+(-[A-Z0-9]+)*$`, helper "Shoppers see this as the offer code") 3. `headline` (200, optional) 4. `starts_at` / `ends_at` (DateTimePicker, required, ends > starts, ≤ 90 days, sent `+05:45`; helper "Ends exclusive — to end at Sunday midnight, choose Monday 00:00").
   **No publish switch.** Create → `/[id]`.

### Detail — `/[id]`

Header: name, code, state, primary **Publish** (when Draft/Paused) or **Unpublish** (Scheduled/Live); quiet **Delete** only when never published.

- Publish confirm: "Publishing locks the code and the campaign can never be deleted. Deals go live at the start time." Overlap refusal → modal listing the server's sentences.
- Unpublish confirm: "Every variant goes back to its regular price immediately."

Sections:

1. **Deals** (items, paginated): SKU (`Mono`) · product + variant suffix (link) · regular price · deal price · % off · flags · actions (Edit price, Remove).
   - **Dead deal** (red): `deal_price >= regular_price` — "Not applying: the regular price is now at or below the deal."
   - Inactive variant (gray): `is_variant_active = false`.
   - **Add deal** modal: `VariantPicker` → shows regular price → `deal_price` (NumberInput, > 0, < regular). If the variant is not `is_default`: notice "Product cards show the default variant's price, so this deal will only show on the product page."
   - Edit price modal: `deal_price` only.
2. **Details**: name, code (read-only once `first_published_at`), headline, dates (**read-only once ended**, with the reason).

State refresh: refetch on window focus and at the next start/end boundary of the campaign on screen.

Errors: code locked / delete refused (409) → notification with server message; field errors inline. Admin + superadmin.

---

## Module 7: Backups `[CONTAINED]` — superadmin only

**Route** `/backups` · **Contract** `api-contracts/backups.md`. List + one action, no form.

Header: "Database backups", one sentence "A copy of the database is written on the server. It can't be downloaded here." Primary **Back up now** — disabled while the newest run is `queued`/`running` (unless queued > 30 min). 409 `BACKUPS_RUN_IN_PROGRESS` → follow `details.run[0]`.

| Accessor     | Title     | Icon                | Render                                                             |
| ------------ | --------- | ------------------- | ------------------------------------------------------------------ |
| `created_at` | Requested | `CalendarBlankIcon` | `dateColumn`                                                       |
| `status`     | Status    | `PulseIcon`         | Queued / Running / Succeeded / **Failed** (red) + failure sentence |
| `file_name`  | File      | `FileIcon`          | `Mono`; "Removed from the server" when `file_deleted_at`           |
| `size_bytes` | Size      | `HardDrivesIcon`    | human size                                                         |
| `sha256`     | Checksum  | `FingerprintIcon`   | first 12 chars + copy button                                       |
| duration     | Took      | `TimerIcon`         | finished − started                                                 |

Polling: the open run every 10 s while `queued`/`running`, not in a background tab; on finish refetch the list. Still queued after 5 min → notice "The backup job on the server doesn't seem to be running — ask whoever runs the server to check the backup timer."

Admin → refusal screen; rail row hidden.

---

## Module 8: Auth + Security `[CUSTOM]` (updates)

**Contract** `api-contracts/authenticate.md` 1.7.2, `_conventions.md` 1.31.0.

Required fixes:

- **MFA enrol** (`/mfa-enroll` and `/security`): a password step first (`current_password`) before the QR code. **Verify** returns `backup_codes` → show them once (copy all / download as .txt / "I've saved them" checkbox before Continue), and say "Every other session was signed out."
- `User` gains `email_verified`, `pending_email`; `AuthEventType` → 25 values; `AuthErrorCode` gains the seven codes; `signInRefusalFor`: `AUTH_MFA_LOCKED` → "Too many wrong codes. Wait 15 minutes."; `RATE_LIMIT_EXCEEDED` → "Too many attempts. Wait a minute."
- False copy rewritten: `NO_SELF_SERVICE_RESET`, `MFA_NO_BACKUP_CODES*`, `PROFILE_READ_ONLY_NOTE`, `DEVICE_LIMIT_NOTE` (a 4th device is refused; nothing is signed out automatically).

New (owner-selected):

- **Backup codes:** door MFA step gets "Use a backup code instead" (sends `backup_code`). `/security`: remaining count (`GET mfa/backup-codes/`), warning at ≤ 3, **Regenerate** (password + authenticator code) → show-once panel.
- **Forgot password:** "Forgot password?" under the sign-in button → modal `identifier` → `POST auth/password/reset/` → always the same sentence ("If that account can reset by email, a link is on its way. Otherwise ask the store owner."). New public route **`/reset-password`** (beside `sign-in/`, no chrome, no gate): reads `#token=`, clears it from the address bar, `new_password` + confirm → `POST auth/password/reset/confirm/` → success → `/sign-in`. `Referrer-Policy: no-referrer` header for that route in `next.config`.
- **Edit own profile** on `/security`: display name, full name, phone → `PATCH auth/me/`. Email is not editable (owner excluded email change; SMTP is off).

Not built: email change, `/verify-email`, `/revert-email`.

---

## Modules 9–12: catalogue + company (updates)

**Structure** (`inventory.md` 1.16.1): attribute form gains `display_as` (Text / Swatch); attribute value form gains `swatch_hex` (`ColorInput`, shown when the attribute is swatch, `""` clears) and shows `usage_count`; category form gains `image` (`MediaSlot`), `meta_title` (70), `meta_description` (160), shows `product_count`; brand form gains `meta_title`/`meta_description`, logo **remove**, renders `logo_url` via `AuthedImage` (fixes stale and doubled URL). Handle `INVENTORY_ATTRIBUTE_IN_USE` / `INVENTORY_ATTRIBUTE_VALUE_IN_USE` on update and `INVENTORY_CATEGORY_TREE_INVALID` on move (notification, revert the drag).

**Products:** list gains thumbnail (`primary_image_url` via `AuthedImage` `?w=320`), price range (`price_min`–`price_max`), `stock_total`, server `?ordering=`; `featured` filter becomes tri-state. Basics tab gains `video_url` (optional `https://`, 500). Images tab renders through `AuthedImage` (`?w=320` thumbs, `?w=1024` preview). Variant deactivate/delete handle `INVENTORY_PRODUCT_PUBLISH_BLOCKED` ("Archive the product first"); after a variant delete, refetch images; after a category change, refetch attributes. SKU client check `^[A-Z0-9._-]+$` (upper-case as typed). Fix return types of `replaceSpecifications` / `replaceAttributes` / `createRelated`. Related tab picks with `ProductPicker`.

**Stock:** ledger gains `balance_after` column and `reason` / `date_from` / `date_to` filters; `getVariantSummary` → `GET inventory/variants/<id>/` (drop the last fixture).

**Company** (`company.md` 1.4.1): hours read from `CompanyAdmin.hours` (the `GET hours/` call is removed); each image its own PATCH; media through `toApiPath` (no extra `?v=`); image **remove**; new fields `whatsapp_number` (`+` and 8–15 digits, helper "International form, e.g. +97798…; blank hides the WhatsApp button"), `map_url` (`https://`, 500), `vat_registered` (Switch) grouped with PAN under "Shown on the storefront footer"; client limits for the existing fields; copy: PAN **is** public now.

---

## Module 13: Accounts + Audit (updates)

**Accounts:** type rows as `AccountAdmin` (`User` + `blocked_at`, `blocked_reason`); view shows block time and full reason, email verified/pending; `AUTH_EMAIL_TAKEN` (409) → email field; "saved" copy says a new email applies once its owner opens the link; label the 8 new event types (`AUTH_EVENT_TONES`).
**Audit:** `FISCAL_YEAR_PATTERN` checks consecutive years; refresh the stale `source` comments; keep data-driven facets; nothing hides orders/customers events.

---

## Module 14: Overview `[NOT_CONTAINED]` — catalogue health

**Job:** "What in the catalogue and storefront needs me today?"

Tiles (`StatTiles`, each a link; counts via `meta.count` with `page_size=1` where a filter exists):

| Tile       | Source                                                                  | Links to                                      |
| ---------- | ----------------------------------------------------------------------- | --------------------------------------------- |
| Drafts     | `inventory/products/?status=draft`                                      | `/catalogue/products` (draft filter)          |
| Low stock  | `inventory/variants/low-stock/`                                         | `/catalogue/stock`                            |
| Live deals | `promotions/admin/campaigns/?state=live` (+ scheduled count as context) | `/campaigns`                                  |
| Storefront | live collections + live hero slides (both small, full lists)            | `/storefront/collections`, `/storefront/hero` |

**Needs attention** list (each row links): live campaigns ending within 48 h; live
collections with nothing visible; live hero slides whose product isn't shown;
campaigns with dead deals are **not** listed (would need every item list).
Empty → "Nothing needs you right now." Each region loads and fails independently.

---

## Module 15: Chrome

Nav rail per the breakdown (`navigationFor` hides Accounts **and Backups** for an
admin). Command palette sources: products, collections, campaigns (drop orders,
customers). `app/` re-exports for every new route; `/reset-password` beside
`sign-in/`. AI maps: app `docs/AI.md` (routes, modules, nav), a `docs/AI.md` per new
module, `modules/storefront/` group noted.

---

## Gaps carried to the backend (not blocking)

Per digest Gaps sections; the ones that shape UI: no bulk reorder (FAQ/hero/
collections), no topic list, no alt text, no scheduled publishing, no slug
redirects, no concurrency control (last save wins), `is_visible` without a reason,
no campaign archive/report, superadmin edits filed as `admin` in audit,
`entity_type` values unpublished.
