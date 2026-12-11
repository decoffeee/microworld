# mwi-web live API integration — tracker

Source plan: `plan-to-do.md` (D1–D11 approved). Branch: `dev/mwi-web-live-integration`.
Supersedes `.todo/implementation-web.md` (outdated — ignore).

## Phases

### Phase 0: Setup

- [x] Create branch `dev/mwi-web-live-integration`
- [x] Confirm `.env.local`: `NEXT_PUBLIC_API_URL` points at the running backend and
      `NEXT_PUBLIC_USE_FIXTURES=false`
- [x] ~~Smoke-test the backend~~ — waived (user, 2026-12-09): APIs assumed to work as documented: `GET /health/`, `GET /api/v1/inventory/public/navigation/`,
      `GET /api/v1/content/public/hero/`, and that CORS allows the web origin
- [x] Pull the real attribute codes (D4) and category slugs (D2) from the running backend
- [x] ~~Confirm the backend has **test data**~~ — gaps go to `apps/mwi-web/updates-backend.md`; static demo content stays as the fallback: departments, categories, products with
      variants, images and a deal, at least one collection, hero slide and campaign.
      Without it every page falls back to its empty or static state and nothing can be
      checked.
- [x] Backend env (dev default allows localhost:3000): `CORS_ALLOWED_ORIGINS` includes the web origin (e.g.
      `http://localhost:3000`). In staging and production this is required, or every call
      fails with a CORS error.

#### Phase 0 findings (2026-12-09)

- `.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` ✔; `NEXT_PUBLIC_USE_FIXTURES` was `true`, now `false`.
- **BLOCKED: backend not running.** Nothing on :8000; Postgres (brew `postgresql@16`) and Redis stopped; no `.backend/.venv`, no `.env.development` (README's `.env.development.example` does not exist); Docker not installed.
- CORS (static read): dev settings default `CORS_ALLOWED_ORIGINS` includes `http://localhost:3000` ✔. Live preflight not yet run.
- D4 codes (from `seed_demo_catalogue.py`): `processor` (Laptop only), `ram` (Laptop), `storage` (Laptop/Smartphone/Tablet) ✔. Colour attribute code is `colour`; seed sets no `display_as`/`swatch_hex`.
- Seeded category slugs: laptops, monitors, smartphones, tablets, headphones → (over-ear-headphones, wireless-earbuds), keyboards, mice, gaming-laptops. Departments: computing, mobile, audio, peripherals, gaming.
- D2 resolved (user): the 4 matching tabs filter `category + brands=apple`; the other 7 are logged pending.
- D2 mismatch (was): home tabs are Apple product lines (Mac, iPhone, iPad, Watch, Vision Pro, AirPods, AirTag, TV, HomePod, Accessories, Gift Card); only ~4 map to a seeded category, and a category alone isn't Apple-only.
- Seed gaps: no seed for `content` (hero, collections, FAQ, blog) or `promotions` (campaigns/deals); no swatches.

### Phase 1: Bring the data layer up to the current contract (no UI touched)

Files: `modules/catalogue/catalogue.{types,api,hooks,keys,adapters,fixtures}.ts`, and the new
`modules/content/` + `modules/company/` data files (`*.api.ts`, `*.types.ts`, `*.hooks.ts`,
`*.keys.ts` only, with no components).

- [x] `catalogue.types.ts`: add `Deal`, `swatches`, `default_variant`,
      `price_min/max`, `rating_average/count` and `deal` on `ProductCard`; `is_default` and
      `deal` on variants; `unit`, `display_as` and `swatch_hex` on coordinates; `video_url`;
      `related: (ProductCard & { product_id, relation })[]`; `release_years` and the
      numeric `min/max` facets; the `Ordering` union extended with
      `rating|popular|discount|curated`; `ProductQuery` gains `department`, `on_sale`,
      `release_years`, `collection`
- [x] `catalogue.api.ts`: `productQueryParams` sends the new params;
      `fetchAutocomplete` returns `{ products, categories, brands }`; add
      `fetchBestsellers({ days, limit })` (`orders/public/bestsellers/`) and
      `recordProductView(slug)` (`POST …/view/`)
- [x] `catalogue.keys.ts` / `catalogue.hooks.ts`: keys and hooks for the above
      (`useBestsellers`, `useRecordProductView` as a `useMutation`)
- [x] `modules/content/`: `fetchHeroSlides`, `fetchCollections`, `fetchCollection(slug)`
      and their hooks (taxonomy-style stale time; storefront_read budget)
- [x] `modules/company/`: `fetchCompanyProfile` and `useCompanyProfile` (stale time 1h)
- [x] **Adapters into the shapes the UI already takes** (`catalogue.adapters.ts`):
  - `toCardProduct(ProductCard) → components/ProductCard#Product`:
    - `id` = slug, `group` = category_slug
    - `price` = number(deal?.price ?? price)
    - `originalPrice` = compare_at_price (or the regular price when a deal applies)
    - `image` = mediaUrl(primary_image.url, `?w=640`)
    - `colors` = swatches[].swatch_hex
    - Cards with no price (no active variant) are skipped, because the card expects a
      number.
  - `toProductData(ProductDetail, navigation) → modules/product/types#PropProductData` (placed in `modules/product/product.adapters.ts`).
    Field map in Phase 5.
  - `toFeaturedCollection(dto) → modules/featured/types#FeaturedCollection` (placed in `modules/content/content.adapters.ts`):
    - `page_title` → `title`
    - `header_image_url` / `card_image_url` → mediaUrl
    - `text_color` / `action_color` fall back to today's `"dark"` when `""`
- [x] `mediaUrl` width helper: add `?w=` **only** to product image URLs
      (`/inventory/images/<id>/file/`). Brand, category, collection and company URLs
      already carry `?v=` and reject unknown params.
- [x] Null-safety in adapters: a product with no active variant has `price: null`. The
      card skips it; the product page shows "—" and an out-of-stock state, never `NaN`.
- [x] Update `catalogue.fixtures.ts` so the fixtures mode still type-checks
- [x] Verify: `pnpm format && pnpm --filter mwi-web check-types && pnpm --filter mwi-web lint`
- [x] Commit `[mwi-web/catalogue] update: align data layer with backend 0.4 contract`

### Phase 2: Site chrome (nav, search, footer, WhatsApp)

- [x] `config/navigation.ts`: keep the types, `exploreHref` and `NAV_PAGES`. Add
      `toNavCategories(departments, brandFacets)` that builds the **same `NavCategory`
      shape** per D1, with links to `/explore?category=<slug>` / `?department=` /
      `?brands=<slug>`. Static `NAV_CATEGORIES` stays as the loading/error fallback.
- [x] `layouts/site/navigation/index.tsx` (+ new `navigation.hooks.ts`; `megamenu.tsx` needed no change): source `NAV_CATEGORIES` from
      `useNavigation()` (+ lazy brand facet on open). Phone text ←
      `phone_primary, phone_secondary`; "Visit Store" href ← `map_url` (fallback
      `STORE_MAP_URL`).
- [x] `layouts/site/navigation/search.tsx`: the spotlight actions follow the live nav.
      As the user types (≥2 chars, debounced), add autocomplete groups: Products →
      product page, Categories → `/explore?category=`, Brands → `/explore?brands=`.
      Same `Spotlight` component and props.
- [x] `layouts/site/index.tsx` footer: phone and email text ← profile (per D5).
      Everything else stays static.
- [x] `config/contact.ts` + `modules/product/whatsapp.ts`: number ← profile
      `whatsapp_number`, falling back to the env var
- [x] Verify + commit `[mwi-web/layouts] update: live navigation, search and contact details`

### Phase 3: Home

Change `modules/home/api/products.ts` to use the real hooks. Section components change only
their data import.

- [x] Hero (`sections/hero/index.tsx`): first slide of `useHeroSlides()`:
  - name = `product.name`, description = `product.short_description`
  - price = `deal.price ?? product.price`; strike = regular price under a deal, else `display_price` when higher, else `compare_at_price` (contract: `display_price` is display-only, never the charged price)
  - href = productHref, video id = `youtube_video_id`
  - With no slides, use the current constants (D6).
  - `VIDEO_SRC` is built at module scope from `HERO.videoId` today. It moves inside the
    component so it can use the slide's id. The iframe markup is unchanged.
  - The slide's `quote` field has no slot in the current hero → pending.
- [x] Featured cards (`sections/featured/index.tsx`): `useCollections()` →
      `toFeaturedCollection`. Loading uses the existing skeleton; on empty or error, fall
      back to the static list.
- [x] Sale (`sections/sale`): per D8, default `public/products/?on_sale=true&ordering=discount&page_size=5`
- [x] Popular (`sections/popular`): `public/bestsellers/?limit=10`, falling back to `ordering=popular` (most viewed) while bestsellers is `[]`
- [x] Category (`sections/category`): rail ← `public/products/?category=<tab slug>`
      per D2 (the tab selection actually filters now)
- [x] Remove the `DUMMY_PRODUCTS` block from `home/api/products.ts`
- [x] Verify + commit `[mwi-web/home] update: hero, collections and rails from the API`

### Phase 4: Explore + featured collection pages

- [x] `modules/explore/api/products.ts`: `useExploreListing` (replaces `useProductsList`; shared with featured) calls `fetchProducts` with
      `include_facets=true`, `page_size=PAGE_SIZE`, and maps `{rows, meta}` →
      `{ items, total: meta.count, page, pageSize }` (the existing response type). Delete
      `DUMMY_PRODUCTS`.
- [x] Filter state → query, in a new `explore.utils.ts`:
  - brands → `brands` (slugs)
  - categories → `category` (D3)
  - colors → `values` (swatch attribute value ids)
  - releaseYears → `release_years`
  - processors/ram/storage → `values` (D4)
  - priceRange → `price_min/price_max`, sent only when moved off `[0, PRICE_MAX]`
  - sort map → `newest|price_asc|price_desc|rating|popular`
  - search → `q`
- [x] `modules/explore/types.ts`: `FILTER_OPTIONS` stops being a static export and is
      built from `meta.facets` + navigation by `toFilterOptions()` (same object shape:
      `brands[]`, `categories[]`, `colors[{name,hex}]`, `releaseYears[]`, `processors[]`,
      `ram[]`, `storage[]`). Labels stay the panel's values; a merged lookup maps them to slugs/ids.
- [x] `ExploreFiltersPanel.tsx`: read options from a new `options` prop instead of the
      import. **Only the data reference changes**; the JSX loops stay identical.
- [x] `modules/explore/index.tsx`: also read `category`, `department` and `brands` from
      the URL (the nav links now send them), keeping `q`/`brand` working
- [x] An out-of-range page renders as empty (`listTolerant` already does this);
      `VALIDATION_ERROR` behaves as an empty result rather than a crash
- [x] `modules/featured/api/collections.ts`:
      `useFeaturedCollection` ← `content/public/collections/<slug>/` (404 → `null` → the
      existing "no longer available" branch). `useCollectionProducts` ← the same listing
      with `collection=<slug>`; it omits `ordering` while the toolbar is on its default,
      so the collection keeps its curated order.
- [x] `modules/featured/types.ts`: keep the `FeaturedCollection` interface; the static
      array is kept only as the home-card fallback (Phase 3)
- [x] Verify + commit `[mwi-web/explore] update: listing, facets and collections from the API`

### Phase 5: Product detail

- [x] `modules/product/index.tsx`: slug ← `useParams().id` instead of the hard-coded
      string. Data ← `useProductDetail(slug)` → `toProductData`. A 404 goes to the existing
      `notFound()`; any other error is re-thrown (D9). Related strip ← `detail.related` →
      `toCardProduct` (drops the `usePopularProducts` borrow). Fire `recordProductView`
      once per slug (a `useMutation`, guarded so React strict-mode double-mount doesn't
      count twice).
- [x] `modules/product/product.api.ts`: delete the fixture object; re-export the adapter-
      backed fetch
- [x] `PropProductData` field map (type unchanged). Fields marked pending go in the
      pending file.

| UI field                                          | Source                                                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `id`, `shortName`                                 | `id`, `name`                                                                                                                 |
| `fullName`                                        | `short_description` (fallback `name`)                                                                                        |
| `productCode`                                     | default variant `sku`                                                                                                        |
| `offerCode`                                       | default variant `deal.code` (campaign code), else omitted                                                                    |
| `brand`, `brandLogo`                              | `brand.name`, `mediaUrl(brand.logo_url)`                                                                                     |
| `breadcrumbs`                                     | department → category chain from cached navigation via `category_slug`, links to `/explore?…`                                |
| `images`                                          | `galleryFor(images, defaultVariant)` → `mediaUrl(url + ?w=1024)`                                                             |
| `colorOptions`                                    | distinct `coordinates` with `display_as: "swatch"` → `{ name: value, hex: swatch_hex }`                                      |
| `price`, `mrp`, `currency`                        | `deal.price ?? price`; `compare_at_price` (or the regular price under a deal); en-IN formatted; `"रु"`                       |
| `dealEndsAt`                                      | `deal.ends_at` (drives the existing `Countdown`)                                                                             |
| `inStock`                                         | default variant `availability !== "out_of_stock"`                                                                            |
| `rating`, `reviewCount`                           | `rating_average ?? 0`, `rating_count`                                                                                        |
| `videoUrl`                                        | `video_url` (falls back to the hero reel as it does today)                                                                   |
| `specHighlights`                                  | `attributes[]` → `{ label: attribute, value: value + unit }`                                                                 |
| `specifications`                                  | `specifications[]` ordered by group/display_order → `{ label, value }`                                                       |
| `vatInclusive`                                    | `true` (prices are VAT-inclusive by contract)                                                                                |
| `freeShipping`, `ratingAudience/Emojis/Breakdown` | `freeShipping` stays `true` (D7); rating audience/emojis/breakdown have no source and are not rendered — left empty; pending |

- [x] Verify + commit `[mwi-web/product] update: product detail from the API`

### Phase 6: New screens — FAQ and Blog

Built in the storefront's own vocabulary: `Section` / `SectionHeading`, `Reveal`, the
`TYPE` / `SPACING` / `GRID` / `MEDIA` tokens, the page header pattern from `/explore` (big
title + muted second phrase), and Mantine via `@peppermint/ui`. No new tokens, no new
colours.

**Data (`modules/content/`, extends Phase 1)**

- [x] `content.types.ts`:
  - `FaqItem { id, question, answer, topic }`
  - `BlogCard { slug, title, excerpt, cover_image_url, author_name, published_at, published_at_bs }`
  - `BlogPost` = `BlogCard` + `{ body, seo_title, seo_description }`
- [x] `content.api.ts`: `fetchFaq()` (`listAll`), `fetchBlogPosts({ page })`
      (`listTolerant`, page size 12), `fetchBlogPost(slug)` (`get`)
- [x] `content.keys.ts` / `content.hooks.ts`: `useFaq` (1h stale), `useBlogPosts(page)`
      (`keepPreviousData`), `useBlogPost(slug)` (`retry: false`, so a 404 resolves fast)
- [x] `content.utils.ts`: `groupFaqByTopic`. It groups in the order topics first appear,
      compares topics as exact text, and puts the `topic: ""` items last with no heading.
- [x] Fixtures for all three, so fixtures mode keeps working

**Shared**

- [x] `pnpm --filter mwi-web add react-markdown remark-gfm` (D11)
- [x] `components/Markdown/index.tsx` (+ `Markdown.module.css` only if needed): wraps
      `react-markdown` in Mantine `Typography` (v9 name of `TypographyStylesProvider`). GFM is on and raw HTML is
      off. External links open in a new tab.
- [x] Routes (thin, like the existing ones): `app/(site)/faq/page.tsx`,
      `app/(site)/blog/page.tsx`, `app/(site)/blog/[slug]/page.tsx`. The static `blog`
      segment wins over the catch-all product route `/[group]/[id]`, so `/blog/<slug>`
      never reaches the product page.
- [x] Nav entry points per D10

**`/faq` → `modules/faq/` (`ModuleFaq`)**

- [x] Header: "frequently asked" + muted "questions." (same layout as `/explore`)
- [x] One block per topic: the topic as a `SectionHeading`, then a Mantine `Accordion` of
      questions. The question is plain text and the answer is `<Markdown>`.
- [x] States:
  - loading: accordion-row skeletons
  - empty: "No questions yet." plus the store phone/email from the company profile
  - error: a short message with a retry button
- [x] Accessibility: Accordion gives button/region semantics. `id`-based anchors
      (`/faq#<id>`) let staff link to a single answer.

**`/blog` → `modules/blog/` (`ModuleBlog`)**

- [x] Header: "the blog" + muted "stories & guides."
- [x] Grid of post cards (`GRID.railCols`), each card a link to `/blog/<slug>`:
  - cover image (`mediaUrl`, `fit="cover"`, a neutral placeholder when there is no
    cover)
  - date in AD with the BS twin (`lib/bs.ts` `formatBoth`)
  - title, and the excerpt clamped to 3 lines
  - author
- [x] Pagination below the grid, the same component and placement as explore. The page
      lives in `?page=`. An out-of-range page renders as empty.
- [x] States:
  - loading: card skeletons in the grid
  - empty: "No posts yet."
  - error: a message with a retry button

**`/blog/<slug>` → `modules/blog/pages/post/` (`ModuleBlogPost`)**

- [x] Narrow reading column (`Container size="sm"`), with a "Back to Blog" button styled
      like the product page's "Back to Explore"
- [x] Title (`TYPE.pageTitle`), then the byline: author · AD date (BS date)
- [x] Cover image full width when present. Its alt text is the post title, because the
      backend has no alt text field.
- [x] Body as `<Markdown>`
- [x] A `404` calls `notFound()`; any other error shows the error message with retry
- [x] Loading: title, byline and paragraph skeletons

- [x] Verify: format + check-types + lint + build ✔. **Not done:** the run-through with real data, empty data and the backend down (no running backend; waived by user)
- [x] Commit `[mwi-web/content] add: FAQ and blog screens`

### Phase 7: Pending file, docs, final verification

- [x] Write `apps/mwi-web/updates-backend.md` (backend todos: content/promotions/swatch seed data, Apple-line categories)
- [x] Write `apps/mwi-web/pending-integration.md` (§4 below, finalised with D1–D11 outcomes)
- [x] `apps/mwi-web/docs/CONTRACT.md`: add a row each for `content` (hero, collections, FAQ, blog) and
      `promotions` (public routes) and note that the `mwi-admin/docs/backend` intake is stale
      (2026-09-14). No other doc changes.
- [x] Decide fate of `lib/mode.ts` fixtures: keep the seam (fixtures updated in Phase 1)
- [x] (format scoped to this branch's files) `pnpm format && pnpm --filter mwi-web check-types && pnpm --filter mwi-web lint && pnpm --filter mwi-web build`
- [ ] **NOT DONE (no running backend).** Manual pass against the live backend: `/`, `/explore` (search, each filter,
      sort, paging), a `/featured/<slug>`, a product with variants and a deal, an unknown
      slug (404), and backend down (error/skeleton states)
- [ ] **NOT DONE (no running backend).** Throttle check: browse quickly for a minute and confirm no `429 RATE_LIMIT_EXCEEDED`
      in the network tab (120/min/IP is shared by everyone behind one NAT)
- [ ] Confirm the fixtures mode still runs (`NEXT_PUBLIC_USE_FIXTURES=true`). Partial: it type-checks and builds, and all 8 routes return 200 from the running dev server (server render only)
- [x] Commit, push the branch, then ask whether you want a review

- [x] Claude-only review: 11 findings, 9 fixed in dec43d5; #8 (curated sort) documented in pending-integration.md #21; #11 (gallery ?w=1024) not applicable, no zoom.
