# API Contract — Content

> Synced from: `docs/backend/content/` · backend version **1.4.0** (2026-12-11) ·
> synced 2026-12-12
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin content` when the Change History moves past
> 1.4.0.

**Base path:** `/api/v1/content/` · **45 endpoints, of which 34 are this app's**
(`admin/…`: pages 5, collections 5, collection items 3 + reorder 1, FAQ 5,
blog 5, hero 5, home sections 5) **plus the 2 image streams** for staff
preview. The 9 `public/…` reads belong to `apps/mwi-web`. A collection's product grid is not
served here — it is inventory's public listing with `?collection=<slug>`.

Five resources, all staff-authored and storefront-rendered: **policy pages**,
**collections** (+ ordered items, header and card images), **FAQ items**, **blog
posts** (+ cover), **home hero slides** and **home Browse sections** (categories
pinned to the storefront home). Not a page builder: bodies are
Markdown without HTML.

## Deviations from the global conventions

- **Creates 201; updates, the reorder and deletes 200.** A delete answers
  `data: {}` with `message: "Deleted."` (an item removal: `"Removed."`);
  `message` is `""` everywhere else.
- **Slug collisions are a domain `409`** (`CONTENT_*_SLUG_TAKEN`), not the plain
  `VALIDATION_ERROR` inventory uses. Do not share a slug-error handler across
  the two digests.
- **`BAD_REQUEST` (400)** — a code absent from the global table — answers a
  request carrying **more than one file**. Nothing is saved.
- **A page past the end is `NOT_FOUND` (404).** The first page of an empty list
  is `200` with `data: []`. After deleting the last row of the last page, step
  back a page rather than rendering a 404.
- **One unpaginated admin list:** a collection's items (bare array, ≤ 200). The
  hero list paginates but holds ≤ 20 — `?page_size=20` returns all of it.
- **Image URLs are paths that already include `/api/v1`**
  (`/api/v1/content/collections/<id>/images/header/?v=…`). Resolve them against
  the API **origin**, never through the `api` instance — its `baseURL` already
  carries `/api/v1` and the prefix would double.
- **The image streams return raw bytes, not the envelope** (a 404 is still a JSON
  envelope). They treat a bad/expired staff token as **anonymous → 404, never
  401**, so the api-client's refresh never fires. See _Image previews_.
- **`null` semantics differ per resource** — see each write section. `""` clears
  an optional text everywhere; `null` on a text field is always a 400.
- **Naive datetimes are read as Nepal time** (`2026-12-10T09:00:00` = 09:00
  NPT). Responses are UTC `…Z` with a `_bs` twin. Send an explicit `+05:45`
  offset to remove the ambiguity.
- **Text is NFC-normalized and trimmed on write.** Length limits count the text
  _as sent_. Compare dirty state against the response, not what was typed.
- **Unknown/read-only fields in a write are silently ignored**, and a no-op PATCH
  saves nothing and writes no audit event.
- **No list takes a filter or `ordering` param** — only `?q=` (and not even that
  on the hero). Orders are fixed per resource (§ List params).
- **No authority split.** Superadmin and admin may both do everything here; no
  content endpoint is in the superadmin-only set.

## Models

```ts
import type { BsDate } from "@/lib/types";

/** inventory's product status — see inventory.md `ProductStatus`. */
export type ProductStatus = "draft" | "published" | "archived";

/** The thin product reference on a collection item and a hero slide. */
export interface ContentProductRef {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
}

// ── Pages ────────────────────────────────────────────────────────────────

export interface PageAdmin {
  id: string;
  slug: string;
  title: string;
  /** CommonMark/GFM, no HTML. Absent from list rows. */
  body: string;
  seo_title: string; // "" when unset
  seo_description: string; // "" when unset
  is_published: boolean;
  /** The shopper-facing "Last updated": moves ONLY on a title/body change. */
  last_updated_at: string;
  last_updated_at_bs: BsDate;
  created_at: string;
  /** Moves on every save. */
  updated_at: string;
}

/** Staff list rows — read one page for its body. */
export type PageAdminRow = Omit<PageAdmin, "body">;

// ── Collections ──────────────────────────────────────────────────────────

export interface CollectionAdmin {
  id: string;
  slug: string;
  label: string;
  card_title: string;
  page_title: string;
  tagline: string;
  /** Plain text, never Markdown or HTML. */
  description: string;
  /** API-origin-relative path with `?v=`, or null when unset. */
  header_image_url: string | null;
  card_image_url: string | null;
  /** "#RRGGBB" upper-case, or "" (storefront default). */
  text_color: string;
  action_color: string;
  is_published: boolean;
  shows_from: string | null;
  shows_from_bs: BsDate | null;
  shows_until: string | null;
  shows_until_bs: BsDate | null;
  /** is_published && shows_from ≤ now < shows_until. Computed at read. */
  is_live: boolean;
  position: number;
  item_count: number;
  /** Items whose product the storefront shows now. */
  visible_item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CollectionItem {
  id: string;
  product: ContentProductRef;
  /** 0-based; gaps after a removal until the next reorder. */
  position: number;
  /** Product published under an active brand, category and department. */
  is_visible: boolean;
  created_at: string;
}

// ── FAQ ──────────────────────────────────────────────────────────────────

export interface FaqAdmin {
  id: string;
  question: string;
  /** Markdown, page-body rules. */
  answer: string;
  /** Free text, "" = ungrouped. Case-SENSITIVE grouping on the storefront. */
  topic: string;
  /** 0–1,000,000; not unique — ties go by created_at, oldest first. */
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

// ── Blog ─────────────────────────────────────────────────────────────────

export interface BlogAdmin {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Absent from list rows. */
  body: string;
  /** API-origin-relative path with `?v=`, or null. */
  cover_image_url: string | null;
  /** A plain-text byline, not an account. */
  author_name: string;
  seo_title: string;
  seo_description: string;
  is_published: boolean;
  /** Null until FIRST published, then frozen forever (republish keeps it). */
  published_at: string | null;
  published_at_bs: BsDate | null;
  created_at: string;
  updated_at: string;
}

export type BlogAdminRow = Omit<BlogAdmin, "body">;

// ── Home hero ────────────────────────────────────────────────────────────

export interface HeroSlideAdmin {
  id: string;
  product: ContentProductRef;
  is_visible: boolean;
  /** As entered; may carry `&t=`. */
  youtube_url: string;
  /** 11 chars; null only for an unreadable legacy link — treat as no video. */
  youtube_video_id: string | null;
  quote: string;
  /** Money string, 2 dp, NPR, > 0; DISPLAY ONLY. lib/money.ts. */
  display_price: string | null;
  is_published: boolean;
  shows_from: string | null;
  shows_from_bs: BsDate | null;
  shows_until: string | null;
  shows_until_bs: BsDate | null;
  is_live: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

// ── Home Browse sections ─────────────────────────────────────────────────

export interface HomeSectionAdmin {
  id: string;
  category: { id: string; name: string; slug: string; is_active: boolean };
  /** Category active AND its department active. Does NOT count products. */
  is_visible: boolean;
  /** `""` when blank — the storefront then shows the category's name. ≤ 80. */
  heading: string;
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}
```

### Write payloads

Server-owned fields (`id`, `is_live`, the counts, the `_url` fields,
`last_updated_at`, `published_at`, the `_bs` twins, `youtube_video_id`,
timestamps) are excluded — sending them is ignored, never an error.

```ts
export interface PageCreate {
  slug: string;
  title: string;
  body: string;
  seo_title?: string;
  seo_description?: string;
  is_published?: boolean; // default false
}
/** `null` is refused on EVERY page field. */
export type PageUpdate = Partial<PageCreate>;

export interface CollectionCreate {
  slug: string;
  label: string;
  card_title: string;
  page_title: string;
  tagline?: string; // default ""
  description?: string; // default ""
  text_color?: string; // default ""
  action_color?: string; // default ""
  is_published?: boolean; // default false
  shows_from?: string | null; // default null
  shows_until?: string | null; // default null
  position?: number; // default 0
  /** Multipart only, AT MOST ONE of the two per request. */
  header_image?: File;
  card_image?: File;
}
/** `null` clears ONLY shows_from, shows_until, header_image, card_image. */
export type CollectionUpdate = Partial<
  Omit<CollectionCreate, "header_image" | "card_image">
> & {
  header_image?: File | null;
  card_image?: File | null;
};

export interface CollectionItemAdd {
  /** inventory product id, any status. */
  product: string;
}
export interface CollectionItemsOrder {
  /** EVERY item id of the collection, exactly once, new order. */
  items: string[];
}

export interface FaqCreate {
  question: string;
  answer: string;
  topic?: string; // default ""
  position?: number; // default: highest + 1
  is_published?: boolean; // default false
}
/** `null` is refused on every FAQ field. */
export type FaqUpdate = Partial<FaqCreate>;

export interface BlogCreate {
  slug: string;
  title: string;
  body: string;
  excerpt?: string;
  author_name?: string;
  seo_title?: string;
  seo_description?: string;
  is_published?: boolean; // default false
  /** Multipart only. */
  cover_image?: File;
}
/** `null` is refused on every field EXCEPT cover_image (clears it). */
export type BlogUpdate = Partial<Omit<BlogCreate, "cover_image">> & {
  cover_image?: File | null;
};

/** JSON only — the hero takes no files. */
export interface HeroSlideCreate {
  product: string;
  youtube_url: string;
  quote: string;
  display_price?: string | null; // send a string, never a float
  is_published?: boolean; // default false
  shows_from?: string | null;
  shows_until?: string | null;
  position?: number; // default: highest + 1
}
/** `null` clears ONLY display_price, shows_from, shows_until. */
export type HeroSlideUpdate = Partial<HeroSlideCreate>;

/** JSON only. `null` on any field is a 400 — send `""` to clear `heading`. */
export interface HomeSectionCreate {
  category: string; // inventory category id; one section per category
  heading?: string; // default ""
  is_published?: boolean; // default false
  position?: number; // default: highest + 1
}
export type HomeSectionUpdate = Partial<HomeSectionCreate>;
```

### Field limits — what the form enforces

| Resource   | Field                             | Rule                                                                         |
| ---------- | --------------------------------- | ---------------------------------------------------------------------------- |
| all slugs  | `slug`                            | `^[a-z0-9]+(-[a-z0-9]+)*$`, any case in (stored lower), page/collection ≤ 80 |
| blog       | `slug`                            | same pattern, **≤ 120**                                                      |
| page, blog | `title` / `body`                  | required, not blank; ≤ 200 / ≤ 100,000                                       |
| page, blog | `seo_title` / `seo_description`   | ≤ 70 / ≤ 160, may be `""`                                                    |
| blog       | `excerpt` / `author_name`         | ≤ 300 / ≤ 100, may be `""`                                                   |
| collection | `label` / `card_title` / `page_…` | required, not blank; ≤ 40 / ≤ 80 / ≤ 150                                     |
| collection | `tagline` / `description`         | ≤ 200 / ≤ 2,000, may be `""`, plain text                                     |
| collection | `text_color`, `action_color`      | `#RRGGBB` (either case) or `""`                                              |
| collection | `position`                        | whole number ≥ 0 (no documented upper bound)                                 |
| FAQ        | `question` / `answer` / `topic`   | required ≤ 300 / required ≤ 10,000 / ≤ 60 may be `""`                        |
| FAQ, hero  | `position`                        | 0–1,000,000                                                                  |
| hero       | `quote`                           | required, not blank, ≤ 300, plain text                                       |
| hero       | `youtube_url`                     | ≤ 200, https YouTube video link (below)                                      |
| home sect. | `heading`                         | ≤ 80, trimmed; `""` = use the category name                                  |
| home sect. | `position`                        | 0–1,000,000                                                                  |
| hero       | `display_price`                   | > 0, ≤ 9999999999.99, ≤ 2 dp, or `null`/`""` to clear                        |
| collection | `shows_until`                     | later than `shows_from` when both set (checked against the STORED other end) |
| hero       | `shows_until`                     | same                                                                         |

**`youtube_url` accepted forms:** https only; `youtube.com` / `www.` / `m.` with
`/watch?v=<id>`, `/shorts/<id>`, `/embed/<id>`, `/live/<id>`; `youtu.be/<id>`;
`youtube-nocookie.com/embed/<id>` — `<id>` is 11 of `[A-Za-z0-9_-]`. Refused:
`http://`, `music.youtube.com`, `/v/<id>`, playlist/channel links, other hosts.
Extra params (`&t=42s`) are kept. The server checks form only, not that the
video exists or is embeddable.

### Markdown bodies (page `body`, FAQ `answer`, blog `body`)

CommonMark + GFM tables/strikethrough. The server refuses, **after** field
validation passes:

- **An HTML tag** — `<` + letter-led name + whitespace, `/` or `>`; `<!--`,
  `<!DOCTYPE`, `<![CDATA[`, `<?`. Checked on the raw text **including code
  spans and fences**. `a < b` is fine; `a<b and c>d` is a tag. Autolinks
  `<https://…>` are fine.
- **A link/image target** whose scheme is not `http`, `https`, `mailto`, `tel`
  (entities decoded, whitespace stripped, case-insensitive). Scheme-less targets
  (`/pages/terms`, `#x`, `//cdn…`) are allowed.

The reasons land in `details.body` (`details.answer` for FAQ) as one of two
**fixed strings** — safe to render verbatim:
`"HTML tags are not allowed; use Markdown."` and
`"Links may use http, https, mailto or tel, or a relative path; not <scheme>:."`.

The editor preview must render as the storefront does: CommonMark/GFM, **raw
HTML off**, no linkify beyond GFM's. `apps/mwi-web` uses `react-markdown` +
`remark-gfm`; `mwi-admin` has no Markdown renderer yet (see Gaps).

## Endpoints

All `admin/…` rows: staff Bearer token + `is_staff`; 1000/hour budget.

| Endpoint                                        | Method | Permission key                        | Returns                                      |
| ----------------------------------------------- | ------ | ------------------------------------- | -------------------------------------------- |
| `/content/admin/pages/`                         | GET    | `content.page.list`                   | `PageAdminRow[]`, paginated, by title → slug |
| `/content/admin/pages/`                         | POST   | `content.page.create`                 | `PageAdmin` (201)                            |
| `/content/admin/pages/<id>/`                    | GET    | `content.page.read`                   | `PageAdmin`                                  |
| `/content/admin/pages/<id>/`                    | PATCH  | `content.page.update`                 | `PageAdmin`                                  |
| `/content/admin/pages/<id>/`                    | DELETE | `content.page.delete`                 | `{}`                                         |
| `/content/admin/collections/`                   | GET    | `content.collection.list`             | `CollectionAdmin[]`, paginated               |
| `/content/admin/collections/`                   | POST   | `content.collection.create`           | `CollectionAdmin` (201) — JSON or multipart  |
| `/content/admin/collections/<id>/`              | GET    | `content.collection.read`             | `CollectionAdmin`                            |
| `/content/admin/collections/<id>/`              | PATCH  | `content.collection.update`           | `CollectionAdmin` — JSON or multipart        |
| `/content/admin/collections/<id>/`              | DELETE | `content.collection.delete`           | `{}` — items + image files go too            |
| `/content/admin/collections/<id>/items/`        | GET    | `content.collection.list_items`       | `CollectionItem[]`, **unpaginated**          |
| `/content/admin/collections/<id>/items/`        | POST   | `content.collection.add_item`         | `CollectionItem` (201), appended             |
| `/content/admin/collections/<id>/items/<item>/` | DELETE | `content.collection.remove_item`      | `{}` (`"Removed."`)                          |
| `/content/admin/collections/<id>/items/order/`  | PUT    | `content.collection.order_items`      | `CollectionItem[]`, renumbered 0…n−1         |
| `/content/admin/faq/`                           | GET    | `content.faq_item.list`               | `FaqAdmin[]`, paginated                      |
| `/content/admin/faq/`                           | POST   | `content.faq_item.create`             | `FaqAdmin` (201)                             |
| `/content/admin/faq/<id>/`                      | GET    | `content.faq_item.read`               | `FaqAdmin`                                   |
| `/content/admin/faq/<id>/`                      | PATCH  | `content.faq_item.update`             | `FaqAdmin`                                   |
| `/content/admin/faq/<id>/`                      | DELETE | `content.faq_item.delete`             | `{}`                                         |
| `/content/admin/blog/`                          | GET    | `content.blog_post.list`              | `BlogAdminRow[]`, paginated                  |
| `/content/admin/blog/`                          | POST   | `content.blog_post.create`            | `BlogAdmin` (201) — JSON or multipart        |
| `/content/admin/blog/<id>/`                     | GET    | `content.blog_post.read`              | `BlogAdmin`                                  |
| `/content/admin/blog/<id>/`                     | PATCH  | `content.blog_post.update`            | `BlogAdmin` — JSON or multipart              |
| `/content/admin/blog/<id>/`                     | DELETE | `content.blog_post.delete`            | `{}` — cover file goes too                   |
| `/content/admin/hero/`                          | GET    | `content.hero_slide.list`             | `HeroSlideAdmin[]`, paginated (≤ 20 rows)    |
| `/content/admin/hero/`                          | POST   | `content.hero_slide.create`           | `HeroSlideAdmin` (201) — JSON only           |
| `/content/admin/hero/<id>/`                     | GET    | `content.hero_slide.read`             | `HeroSlideAdmin`                             |
| `/content/admin/hero/<id>/`                     | PATCH  | `content.hero_slide.update`           | `HeroSlideAdmin`                             |
| `/content/admin/hero/<id>/`                     | DELETE | `content.hero_slide.delete`           | `{}`                                         |
| `/content/admin/home-sections/`                 | GET    | `content.home_section.list`           | `HomeSectionAdmin[]`, paginated (≤ 12 rows)  |
| `/content/admin/home-sections/`                 | POST   | `content.home_section.create`         | `HomeSectionAdmin` (201) — JSON only         |
| `/content/admin/home-sections/<id>/`            | GET    | `content.home_section.read`           | `HomeSectionAdmin`                           |
| `/content/admin/home-sections/<id>/`            | PATCH  | `content.home_section.update`         | `HomeSectionAdmin`                           |
| `/content/admin/home-sections/<id>/`            | DELETE | `content.home_section.delete`         | `{}` (`"Deleted."`) — unpin                  |
| `/content/collections/<id>/images/<kind>/`      | GET    | `content.storefront.collection_image` | **raw bytes**; `kind` = `header` \| `card`   |
| `/content/blog/<id>/cover/`                     | GET    | `content.storefront.blog_cover`       | **raw bytes**                                |

Every staff write records one audit event (`page_created` … `home_section_deleted`,
plus `collection_item_added/removed`, `collection_items_reordered`). Every
admin `<id>` is a UUID; a malformed one is `NOT_FOUND`, not a 400.

### Public endpoints — `apps/mwi-web`, listed for reference only

- `GET /content/public/pages/` — `PageLink[] { slug, title }`, published, by title, unpaginated.
- `GET /content/public/pages/<slug>/` — `PagePublic`; 404 unless published.
- `GET /content/public/collections/` — `CollectionCard[]`, live with ≥ 1 visible product, by position, unpaginated.
- `GET /content/public/collections/<slug>/` — `CollectionPublic` header; 404 unless live.
- `GET /content/public/faq/` — `FaqPublic[] { id, question, answer, topic }`, published, display order, unpaginated.
- `GET /content/public/blog/` — `BlogCard[]`, published, newest first, paginated.
- `GET /content/public/blog/<slug>/` — `BlogPostPublic`; 404 unless published.
- `GET /content/public/hero/` — `HeroSlidePublic[]` (live ∧ visible, with inventory `ProductCard`), ≤ 20, unpaginated.
- `GET /content/public/home-sections/` — `HomeSectionPublic[] { id, heading, category: { id, name, slug, image_url? }, products: ProductCard[1–16] }`, published ∧ visible ∧ ≥ 1 listed product, display order, ≤ 12, unpaginated; `heading` never blank (falls back to the category name). Products are ranked by the backend (featured → 30-day views → newest), subcategories included; `[]` → hide the section.

All public: `storefront_read` 120/min/IP, `Cache-Control: public, max-age=60` —
**a staff change can take up to a minute to show on the storefront.** Say so in
the success toast for publish/unpublish.

## Per-resource rules

### Pages

- **Publish/unpublish is `PATCH { is_published }`.** Live at once; off at once
  (cached ≤ 60 s). No scheduled publishing.
- **`last_updated_at` moves only on a `title` or `body` change** — publishing, a
  slug change or SEO edits leave it. Label it "Last updated (shown to
  shoppers)", distinct from `updated_at`.
- **Preview an unpublished page from the admin read**; the public read 404s.
- **Slug is editable at any time**, and a change moves the public URL with **no
  redirect** — the old one 404s. Warn on a published page.
- **Delete is permanent**; the slug is immediately reusable.

### Collections

- **Publish = `is_published` + optional window.** `is_live` is server truth —
  never compute it client-side. A collection may be created published; it goes
  live when its window allows. A live collection with no visible product is
  live but **absent from the home cards** — surface that from
  `visible_item_count === 0`.
- **Order among collections** is each row's `position` (ties: card title, then
  slug) — one PATCH per collection, **no bulk reorder**.
- **Delete is permanent** and takes the items and both image files; products
  are untouched.
- Any save of the collection's own fields changes both image URLs (`?v=`);
  item add/remove/reorder does not.
- `null` on any text, colour, `is_published` or `position` is a 400 — send `""`.

### Collection items

- **Add** appends one product (`{ product }`); **any status** is allowed — a draft
  stays `is_visible: false` until published. **≤ 200 per collection**, checked
  under a lock (hard cap). A product may be in many collections, once each.
- **No bulk add** — one request per product.
- **Reorder** is `PUT …/items/order/ { items }` with **every** item id exactly
  once. If another admin added/removed one meanwhile →
  `CONTENT_COLLECTION_ORDER_INVALID` with a fixed string that does not say which
  case: refetch, re-apply, resend.
- **Remove** leaves a gap in positions; order is unaffected. Deleting the product
  in inventory removes it from every collection silently.
- Item rows are thin (`id, name, slug, status`) — images, prices, SKUs come from
  the inventory staff product list.

### FAQ

- **≤ 200 items in total**, published or not — create past it is
  `CONTENT_FAQ_FULL`. **The cap is checked without a lock**, so two concurrent
  creates at 199 can both land. Disable "Add" at `meta.count >= 200`.
- **Reorder is one `PATCH { position }` per moved item** — no bulk endpoint.
  Each is audited and costs staff rate budget; a mid-sequence failure leaves a
  mixed order (refetch and retry).
- **`topic` groups case-sensitively** on the storefront (`Delivery` ≠
  `delivery`). There is no topic-list endpoint: build the picker's suggestions
  from the staff list (≤ 200 rows = two pages at `page_size=100`) and steer
  staff to reuse a spelling.
- `position` omitted on create = last. Delete is permanent.

### Blog

- **Publish = `PATCH { is_published: true }`.** The **first** publish sets
  `published_at` and it is **frozen** — unpublishing and republishing keep the
  date and the post's old place in the list (it does not jump to the top).
  `published_at` cannot be set by hand; it is ignored on write.
- Slug ≤ 120, editable, no redirect on change (as pages).
- **Delete is permanent** and deletes the cover file.

### Home hero

- **≤ 20 slides**, live or not — create past it is `CONTENT_HERO_FULL`
  (unlocked check, as FAQ). Disable "Add" at 20.
- **A slide is on the storefront exactly when `is_live && is_visible`.** Show
  both. `is_visible: false` with `product.status === "published"` means the
  brand, category or department is inactive — the API does not say which.
- **`display_price` is display only** — never charged, not a deal, not compared
  to the product's price. Say so beside the field.
- **JSON only.** `null` on `product`, `youtube_url`, `quote`, `is_published`,
  `position` is a 400.
- The same product may be on several slides. **Deleting the product in inventory
  deletes its slides** (no content audit event) — a PATCH then 404s.
- Reorder: one `PATCH { position }` per moved slide.
- A `youtube_url` start time (`&t=`) only survives in the URL; the storefront
  embeds by id.

### Home Browse sections

- **≤ 12 sections**, published or not — create past it is
  `CONTENT_HOME_SECTIONS_FULL` (unlocked check). Disable "Add" at 12.
- **One section per category** — `CONTENT_HOME_SECTION_CATEGORY_TAKEN` (409) on a
  second pin or a PATCH moving onto a pinned category. Pick from inventory's
  staff category list; an inactive category may be staged.
- **On the storefront exactly when `is_published && is_visible` AND the category
  (with subcategories) has ≥ 1 listed product.** The last part is not in the
  admin shape — a published, visible, empty section is silently absent.
- **The row's products are not chosen here.** The backend ranks them (featured,
  then 30-day page views, then newest; subcategories included; up to 16). Staff
  steer a row by featuring products in inventory; hand-picked rows are
  collections. **No brand narrowing, no icon, no row image** beyond the
  category's own image.
- **JSON only.** `null` on any field is a 400; `""` clears `heading`.
- **Deleting the category in inventory deletes its section** — a PATCH then 404s.
- Reorder: one `PATCH { position }` per moved section; ties go by creation time.

## Image uploads

Applies to `header_image`, `card_image` (collections) and `cover_image` (blog).

- **`multipart/form-data` on create or PATCH, ONE file per request.** Two files
  → `BAD_REQUEST`, nothing saved. Recommended flow: create as JSON, then one
  multipart PATCH per image.
- **JPEG, PNG or WEBP** (by decoding, not by extension), **≤ 5 MB and ≤ 40
  megapixels**. Anything else → `VALIDATION_ERROR` keyed by the field sent
  (`header_image`, never `header_image_url`). Validate type and size client-side
  before sending; the megapixel cap can only be checked after decode.
- **Stored re-encoded, metadata stripped, same format, NOT resized or cropped** —
  upload at the size the storefront shows.
- **Clear:** JSON `null`, or an empty multipart value. The old file is deleted.
  A "Remove image" control is valid here (unlike company).
- In a multipart request other fields travel as form values: booleans
  `true`/`false`, `position` as digits, datetimes as text, empty
  `shows_from`/`shows_until` = clear.

### Image previews

An `<img src>` works only while the collection is live / the post is published.
For an admin preview of a draft, **fetch the bytes with the staff token and show
them through `URL.createObjectURL`** (revoke on unmount). Simplest: always fetch
this way in the admin.

> **A stale token on the image streams returns `404`, not `401`.** The stream
> treats an expired, revoked or credential-gated token as anonymous, so the
> api-client's refresh path never triggers. On a 404 for a draft's image:
> refresh the token and retry **once** before rendering "no image".

Before upload, preview the picked `File` locally via an object URL.

## List params

Every paginated list: `?page=`, `?page_size=` (default 20, max 100, clamped).

| List             | `?q=` matches (case-insensitive substring, ≤ 100 chars) | Fixed order                                                             |
| ---------------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| pages            | title, slug                                             | title → slug                                                            |
| collections      | card title, label, slug                                 | `position` → card title → slug                                          |
| collection items | — (unpaginated)                                         | `position`                                                              |
| FAQ              | question, topic                                         | `position` → `created_at` (oldest first)                                |
| blog             | title, slug                                             | never-published drafts (newest created) first, then `published_at` desc |
| hero             | — (`q` ignored)                                         | `position` → `created_at` (oldest first)                                |
| home sections    | — (no `q`, no filter; `?page_size=12` returns all)      | `position` → `created_at` (oldest first)                                |

`?q=` over 100 characters → `VALIDATION_ERROR` with `details.q` — cap the search
input at 100. **No status filter (`is_published`), no `ordering` param, no
other filter** anywhere: a "Published / Draft" tab must filter client-side
within a page or not exist. Note the blog order puts an _unpublished-after-
publishing_ post among the published ones by its frozen date, not with the
drafts.

## Error codes

| Code                                      | HTTP | Where                                         | UI state                                                                                            |
| ----------------------------------------- | ---: | --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                        |  400 | any write; `?q=` too long                     | Inline per field from `details` (incl. image fields; `details.q` on search)                         |
| `BAD_REQUEST`                             |  400 | multipart with > 1 file                       | Should not happen — generic error notification (client bug)                                         |
| `CONTENT_PAGE_BODY_UNSAFE`                |  400 | page create/PATCH                             | Inline under the body editor, reasons from `details.body` verbatim                                  |
| `CONTENT_PAGE_SLUG_TAKEN`                 |  409 | page create/PATCH                             | Inline on slug: "Already in use"                                                                    |
| `CONTENT_COLLECTION_SLUG_TAKEN`           |  409 | collection create/PATCH                       | Inline on slug                                                                                      |
| `CONTENT_COLLECTION_WINDOW_INVALID`       |  400 | collection create/PATCH                       | Inline on `shows_until`                                                                             |
| `CONTENT_COLLECTION_ITEM_DUPLICATE`       |  409 | item add                                      | Info notification "already in"; refetch items                                                       |
| `CONTENT_COLLECTION_ITEM_PRODUCT_INVALID` |  400 | item add                                      | Notification "product no longer exists"; refresh picker                                             |
| `CONTENT_COLLECTION_ITEMS_FULL`           |  400 | item add                                      | Notification; disable picker at 200                                                                 |
| `CONTENT_COLLECTION_ORDER_INVALID`        |  400 | reorder PUT                                   | Revert drag, refetch items, notification "list changed — try again"                                 |
| `CONTENT_FAQ_ANSWER_UNSAFE`               |  400 | FAQ create/PATCH                              | Inline under the answer editor (`details.answer`)                                                   |
| `CONTENT_FAQ_FULL`                        |  400 | FAQ create                                    | Notification "delete one first"; disable Add at 200                                                 |
| `CONTENT_BLOG_SLUG_TAKEN`                 |  409 | blog create/PATCH                             | Inline on slug                                                                                      |
| `CONTENT_BLOG_BODY_UNSAFE`                |  400 | blog create/PATCH                             | Inline under the body editor                                                                        |
| `CONTENT_HERO_PRODUCT_INVALID`            |  400 | hero create/PATCH                             | Inline on the product picker (`details.product`)                                                    |
| `CONTENT_HERO_WINDOW_INVALID`             |  400 | hero create/PATCH                             | Inline on `shows_until`                                                                             |
| `CONTENT_HERO_FULL`                       |  400 | hero create                                   | Notification; disable Add at 20 (`details.product`, not a form field)                               |
| `CONTENT_HOME_SECTION_CATEGORY_INVALID`   |  400 | home section create/PATCH                     | Inline on the category picker (`details.category`); refresh the category list                       |
| `CONTENT_HOME_SECTION_CATEGORY_TAKEN`     |  409 | home section create/PATCH                     | Inline on the category picker: "Already pinned" — edit that section instead                         |
| `CONTENT_HOME_SECTIONS_FULL`              |  400 | home section create                           | Notification "unpin one first"; disable Add at 12                                                   |
| `NOT_FOUND`                               |  404 | detail / write on a deleted id; page past end | Detail → not-found state; mutation → "deleted meanwhile" + invalidate list; list → step back a page |
| `NOT_FOUND`                               |  404 | image stream                                  | Refresh token, retry once, then placeholder                                                         |
| `AUTHENTICATION_*`                        |  401 | admin endpoints                               | api-client refresh → sign-out                                                                       |
| `PERMISSION_DENIED`                       |  403 | `is_staff` turned off                         | Permission-denied state                                                                             |
| `RATE_LIMIT_EXCEEDED`                     |  429 | any                                           | Notification with `Retry-After`                                                                     |

**Validation order** on every write: field validation first, then the domain
check (body safety, slug uniqueness, window, product, cap). A form with a blank
title and an unsafe body sees only `VALIDATION_ERROR` first. `details` on every
`CONTENT_*` code is `Record<string, string[]>` — narrow per code at the call
site, per `_conventions.md`.

## Gaps & assumptions

Questions for the product owner first, then frontend-side gaps.

**For the product owner**

1. **Image dimensions.** The server neither crops nor resizes and serves the full
   file (no thumbnails). What sizes/ratios should staff upload for a collection
   header, a collection card and a blog cover? _Assumption:_ the form shows a
   recommended size once given; none is hardcoded today.
2. **No alt text** on collection images or blog covers. Accept (storefront falls
   back to the title) or request a field?
3. **Slugs are editable after publish with no redirect** — the old URL 404s and
   shared links break. Lock the slug once published, warn only, or ask backend
   for redirects? _Assumption:_ a confirm-dialog warning on published items.
4. **No scheduled publishing for pages or posts**, and `published_at` cannot be
   set — migrated or back-dated posts will all carry their import date. OK?
5. **No edit history for policy pages** — the audit log keeps who/when, not the
   old text. These are customer commitments (backend's own open question).
6. **Bulk reorder** — FAQ (up to 200) and hero are reordered one PATCH per item;
   collections one PATCH each. Ask backend for a bulk order endpoint like the
   collection items'? _Assumption:_ PATCH only moved rows, sequentially, refetch
   on any failure.
7. **No concurrency control** — two editors overwrite each other field-by-field,
   last save wins. Acceptable for a small team?
8. **Any staff account can delete any content** (no superadmin gate, no
   permission-key enforcement). Should deletes of published pages be
   superadmin-only?
9. **`display_price` has no guard** against the product's real price; the thin
   product ref carries no price, so the form cannot warn without an extra
   inventory call. Wanted?
10. **No status filter on any list** and no bulk add of products to a
    collection — confirm neither is needed for launch.

**Frontend / backend clarifications**

11. **`BAD_REQUEST`** is not in the global code table — confirm it is core's
    generic code.
12. **Collection `position` upper bound** is undocumented (FAQ and hero say
    1,000,000). _Assumption:_ the form caps at 1,000,000.
13. **Caps on FAQ and hero are unlocked** — a race can overshoot 200 / 20.
    _Assumption:_ the UI trusts `meta.count` and does not treat > cap as an
    error.
14. **Image stream through the api-client** — the instance unwraps the envelope;
    behaviour on a `responseType: "blob"` response is unverified. Check before
    building the preview helper; it may need a dedicated fetch on the same
    instance with unwrap bypassed.
15. **No Markdown renderer in `mwi-admin`.** The preview should use the
    storefront's `react-markdown` + `remark-gfm` with raw HTML off — adding it
    is a new dependency to flag.
16. **`is_visible: false` gives no reason** beyond `product.status`; an inactive
    brand/category/department is indistinguishable.
17. **Product picker** relies on inventory's staff product list; `inventory.md`
    is pinned at 1.2.0 — re-check before building the picker.
18. **Home Browse sections (1.4.0)** carry no brand narrowing, icon, row image,
    hand-picked products or per-row count, and the admin shape has no "has
    listed products" signal. The storefront's hard-coded tabs (emoji icon +
    `brands=apple`) cannot be reproduced from this contract — a product
    decision, not a frontend gap.
19. **No bulk reorder of home sections** — one PATCH per moved section, each
    audited; a partial failure leaves a mixed order (re-read and retry).

## The typed layer

**Not generated — initial sync, digest only.** No `modules/content` exists yet.
When it is built, the API layer absorbs:

- **Image URL resolution** — one helper that turns a `_url` path into an
  absolute URL against the API origin (not `baseURL`), plus the token-fetch →
  object-URL preview with refresh-and-retry-once on 404.
- **Multipart encoding** — one file per request; booleans and numbers as form
  strings; `null` → empty value for clears.
- **Datetimes** — send with an explicit `+05:45` offset; render via `lib/bs.ts`
  and the `_bs` twins.
- **Money** — `display_price` through `lib/money.ts`, sent as a string.
- **Reorder sequencing** for FAQ / hero / collections (N PATCHes) behind one
  mutation that refetches on partial failure.
