# Plan — `mwi-web` live API integration

**Scope:** make the existing storefront (`apps/mwi-web`) read its data from the new backend
(`.backend`, v0.4.0 + Unreleased, HEAD `5a2e002`). **No frontend or design changes.**
Anything the API cannot feed stays exactly as it is today and is logged in
`apps/mwi-web/pending-integration.md`.

**The one exception: two new screens, FAQ and Blog** (Phase 6). Per your instruction,
these are new UI built from the existing components and tokens so they match the site.

**Out of scope by decision. Not built, not integrated, not logged as pending:** sign-in /
register, account, cart, checkout, orders, wishlist, reviews, plus anything that depends
on them (stock alerts, recently viewed, activity tracking, the account/order email links).
The existing `modules/account/auth`, `modules/cart` and the refresh logic in `lib/api.ts`
are left untouched.

**Branch:** `dev/mwi-web-live-integration` (never `main`).
**Status:** awaiting approval — nothing below has been started.

---

## 0. Ground rules for this work

1. **Data files change; components do not.** Every page keeps its current prop shape
   (`Product`, `PropProductData`, `FeaturedCollection`, `ExploreFilters`). Backend DTOs
   are mapped into those shapes by adapters, so the JSX, styling, copy, layout and
   tokens are untouched.
2. **Where a component file must change, only its data source changes.** For example,
   a hard-coded constant becomes a hook result, or `FILTER_OPTIONS.x` becomes `options.x`.
   No markup, props, classes or styles change. Every such file is listed below.
3. **No API, no change.** Static content without a backend source stays static and gets
   an entry in `pending-integration.md`.
4. **Reuse what exists.** `modules/catalogue/` already has the typed calls, hooks, keys
   and adapters, and no page uses it yet. Integration means wiring pages to it, after
   updating it to the new contract.
5. Every query keeps the existing **loading/empty/error** branches the components already
   render (skeletons are already there).

---

## 1. What the audit found

| Surface (route)                   | Today                                                                                 | Backend source available                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nav megamenu + spotlight          | `config/navigation.ts` static `NAV_CATEGORIES`                                        | `GET inventory/public/navigation/`, `public/brands/`, `public/search/autocomplete/`                                                                               |
| Nav phone / "Visit Store"         | Hard-coded phone text, `STORE_MAP_URL`                                                | `GET company/public/profile/` → `phone_primary`, `phone_secondary`, `map_url`                                                                                     |
| Home hero `/`                     | `FEATURE` constant + `HERO.videoId` token                                             | `GET content/public/hero/` → `youtube_video_id`, `display_price`, `product: ProductCard`                                                                          |
| Home featured cards               | `FEATURED_COLLECTIONS` constant                                                       | `GET content/public/collections/`                                                                                                                                 |
| Home "This week's sale"           | `DUMMY_PRODUCTS.slice(0,5)`                                                           | `GET inventory/public/products/?on_sale=true&ordering=discount&page_size=5`                                                                                       |
| Home "Popular picks"              | `DUMMY_PRODUCTS`                                                                      | `GET orders/public/bestsellers/?limit=10`                                                                                                                         |
| Home "Browse based on categories" | Static Apple tab list + `DUMMY_PRODUCTS`; the selected tab filters nothing            | `public/navigation/` (tabs) + `public/products/?category=<slug>` (rail)                                                                                           |
| Home "difference" cards           | Static                                                                                | **none**                                                                                                                                                          |
| `/explore`                        | `DUMMY_PRODUCTS`, static `FILTER_OPTIONS`                                             | `GET inventory/public/products/?…&include_facets=true` (paginated, facets in `meta.facets`)                                                                       |
| `/featured/[slug]`                | Static collection + `productIds` into dummy list                                      | `GET content/public/collections/<slug>/` + `public/products/?collection=<slug>`                                                                                   |
| `/[group]/[id]` product           | **One hard-coded slug**, fixture object; related strip borrows home's dummy "popular" | `GET inventory/public/products/<slug>/` (variants, images, specs, attributes, `related[]` cards, `deal`, `video_url`), `POST …/<slug>/view/`                      |
| Site footer                       | Hard-coded phone, email, social labels                                                | `company/public/profile/` → `phone_primary`, `contact_email`, `instagram_url`, `facebook_url`, `whatsapp_number`, `map_url`                                       |
| WhatsApp "Place Order"            | `NEXT_PUBLIC_WHATSAPP_NUMBER` env                                                     | `company/public/profile/` → `whatsapp_number` (env stays as fallback)                                                                                             |
| Legal fine print (`TERMS_TEXT`)   | Static                                                                                | none that matches (content pages are separate Markdown pages)                                                                                                     |
| FAQ / Blog                        | **No screens exist**                                                                  | `GET content/public/faq/` (unpaginated, grouped by `topic`), `GET content/public/blog/` (paginated), `GET content/public/blog/<slug>/` → **new screens, Phase 6** |
| Auth / cart / account modules     | API files exist, no route renders them                                                | **Out of scope by decision**: not touched                                                                                                                         |

**Contract drift the integration has to absorb.** The typed layer was written against the
2026-08 intake; the backend has since moved:

- **Autocomplete** now returns `{ products, categories, brands }`, not `string[]`. This
  breaks `fetchAutocomplete`.
- `ProductCard` gains `default_variant`, `price_min`, `price_max`, `rating_average`,
  `rating_count`, `swatches[]` and `deal`.
- Variants gain `is_default` and `deal`; coordinates gain `unit`, `display_as` and
  `swatch_hex`.
- Product detail gains `video_url`, and `related[]` is now full `ProductCard`s.
- The listing gains these params: `department`, `on_sale`, `release_years`, `collection`,
  and orderings `rating|popular|discount|curated`.
- Facets gain `release_years`, `display_as`, `swatch_hex` and numeric `min`/`max`, and
  are now disjunctive.
- Product images accept `?w=320|640|1024`.
- Every image URL is root-relative and goes through `lib/media.ts` (already correct).
  Brand, category and collection URLs carry `?v=`.

Good news for "no design change": the explore sort menu's five options
(`release_date`→`newest`, `price_asc`, `price_desc`, `rating`, `popularity`→`popular`) **all
exist now**, and so do the colour swatches and release-year filters. The current UI fits
the API more closely than the old plan assumed.

---

## 2. Decisions I need from you before Phase 1 (D1–D11)

| #   | Question                                                                                                                                                                                          | My recommendation                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **Megamenu columns.** The backend gives departments → categories. It has no per-department brand list and no "services" links.                                                                    | Top-level tabs = departments. Column 1 "Explore {dept}" = its categories. Column 2 "Shop by brand" = brand facets for that department, fetched **when the menu opens** (one cached call). Column 3 "More from …" stays static → pending. Same layout. |
| D2  | **Home category tabs** use emoji icons, and the backend has no icon field (categories have an optional `image_url`). Rendering images would change the design.                                    | Keep the tab list and emojis static, but give each tab a real backend **category slug** so the rail below shows that category's products. Live tab list → pending.                                                                                    |
| D3  | **Explore "Categories" filter** is multi-select, but the API takes **one** `category`.                                                                                                            | Options come from navigation. Send the **most recently ticked** category, and log multi-category as pending. (Alternative: leave this filter group static/inert.)                                                                                     |
| D4  | **Processor / RAM / Storage filter groups** map to attribute facets whose `code`s are set by admins. They also only compute when the listing is scoped to a category.                             | A small code map (`processor`, `ram`, `storage`). Each group renders whatever the facet returns, so it is empty when the listing isn't category-scoped. I'll confirm the real codes against the backend seed/admin data first.                        |
| D5  | **Footer social labels and nav phone** are plain text with no links today. Making them clickable means `component="a"` with no visual change.                                                     | Only swap the **text values** (phone, email). Leave the labels unlinked and log the hrefs as pending. That is the strict reading of "don't change frontend".                                                                                          |
| D6  | **Hero with zero slides** in the CMS.                                                                                                                                                             | Fall back to the current static `FEATURE` + `HERO.videoId`, so the page never renders an empty hero.                                                                                                                                                  |
| D8  | **"This week's sale" rail source.** `?on_sale=true` returns any discounted, in-stock product. `promotions/public/campaigns/<code>/products/` returns the products of one running campaign.        | `on_sale=true&ordering=discount` (always has data). Use the campaign endpoint only if you want the rail tied to a named campaign.                                                                                                                     |
| D9  | **Product page: API down vs product missing.** Today every non-success result calls `notFound()`, so a 500 or network failure would show "404". The app has no `error.tsx`.                       | Only a real `404 NOT_FOUND` goes to `notFound()`. Any other error is re-thrown to Next's default error boundary. Adding a styled `error.tsx` would be new UI → pending.                                                                               |
| D10 | **How shoppers reach FAQ and Blog.** Nothing links to them today.                                                                                                                                 | Add `FAQ` and `Blog` to `NAV_PAGES` in `config/navigation.ts`. They render exactly like the existing "Explore" link, and the spotlight picks them up automatically. No footer change.                                                                 |
| D11 | **Markdown renderer (new dependency).** FAQ answers and blog bodies are CommonMark/GFM Markdown, and the backend says to render them with **raw HTML off**. Nothing in the repo renders Markdown. | Add `react-markdown` + `remark-gfm`. Raw HTML is off by default (no `rehype-raw`). Links open with `rel="noopener noreferrer"`, and relative links stay on the storefront.                                                                            |
| D7  | **"FREE SHIPPING AVAILABLE"** on the product page has no backend field.                                                                                                                           | Keep it `true` as it is today; pending.                                                                                                                                                                                                               |

---

## 3. Phases

### Phase 0: Setup

- [ ] Create branch `dev/mwi-web-live-integration`
- [ ] Confirm `.env.local`: `NEXT_PUBLIC_API_URL` points at the running backend and
      `NEXT_PUBLIC_USE_FIXTURES=false`
- [ ] Smoke-test the backend: `GET /health/`, `GET /api/v1/inventory/public/navigation/`,
      `GET /api/v1/content/public/hero/`, and that CORS allows the web origin
- [ ] Pull the real attribute codes (D4) and category slugs (D2) from the running backend
- [ ] Confirm the backend has **test data**: departments, categories, products with
      variants, images and a deal, at least one collection, hero slide and campaign.
      Without it every page falls back to its empty or static state and nothing can be
      checked.
- [ ] Backend env: `CORS_ALLOWED_ORIGINS` includes the web origin (e.g.
      `http://localhost:3000`). In staging and production this is required, or every call
      fails with a CORS error.

### Phase 1: Bring the data layer up to the current contract (no UI touched)

Files: `modules/catalogue/catalogue.{types,api,hooks,keys,adapters,fixtures}.ts`, and the new
`modules/content/` + `modules/company/` data files (`*.api.ts`, `*.types.ts`, `*.hooks.ts`,
`*.keys.ts` only, with no components).

- [ ] `catalogue.types.ts`: add `Deal`, `swatches`, `default_variant`,
      `price_min/max`, `rating_average/count` and `deal` on `ProductCard`; `is_default` and
      `deal` on variants; `unit`, `display_as` and `swatch_hex` on coordinates; `video_url`;
      `related: (ProductCard & { product_id, relation })[]`; `release_years` and the
      numeric `min/max` facets; the `Ordering` union extended with
      `rating|popular|discount|curated`; `ProductQuery` gains `department`, `on_sale`,
      `release_years`, `collection`
- [ ] `catalogue.api.ts`: `productQueryParams` sends the new params;
      `fetchAutocomplete` returns `{ products, categories, brands }`; add
      `fetchBestsellers({ days, limit })` (`orders/public/bestsellers/`) and
      `recordProductView(slug)` (`POST …/view/`)
- [ ] `catalogue.keys.ts` / `catalogue.hooks.ts`: keys and hooks for the above
      (`useBestsellers`, `useRecordProductView` as a `useMutation`)
- [ ] `modules/content/`: `fetchHeroSlides`, `fetchCollections`, `fetchCollection(slug)`
      and their hooks (taxonomy-style stale time; storefront_read budget)
- [ ] `modules/company/`: `fetchCompanyProfile` and `useCompanyProfile` (stale time 1h)
- [ ] **Adapters into the shapes the UI already takes** (`catalogue.adapters.ts`):
  - `toCardProduct(ProductCard) → components/ProductCard#Product`:
    - `id` = slug, `group` = category_slug
    - `price` = number(deal?.price ?? price)
    - `originalPrice` = compare_at_price (or the regular price when a deal applies)
    - `image` = mediaUrl(primary_image.url, `?w=640`)
    - `colors` = swatches[].swatch_hex
    - Cards with no price (no active variant) are skipped, because the card expects a
      number.
  - `toProductData(ProductDetail, navigation) → modules/product/types#PropProductData`.
    Field map in Phase 5.
  - `toFeaturedCollection(dto) → modules/featured/types#FeaturedCollection`:
    - `page_title` → `title`
    - `header_image_url` / `card_image_url` → mediaUrl
    - `text_color` / `action_color` fall back to today's `"dark"` when `""`
- [ ] `mediaUrl` width helper: add `?w=` **only** to product image URLs
      (`/inventory/images/<id>/file/`). Brand, category, collection and company URLs
      already carry `?v=` and reject unknown params.
- [ ] Null-safety in adapters: a product with no active variant has `price: null`. The
      card skips it; the product page shows "—" and an out-of-stock state, never `NaN`.
- [ ] Update `catalogue.fixtures.ts` so the fixtures mode still type-checks
- [ ] Verify: `pnpm format && pnpm --filter mwi-web check-types && pnpm --filter mwi-web lint`
- [ ] Commit `[mwi-web/catalogue] update: align data layer with backend 0.4 contract`

### Phase 2: Site chrome (nav, search, footer, WhatsApp)

- [ ] `config/navigation.ts`: keep the types, `exploreHref` and `NAV_PAGES`. Add
      `toNavCategories(departments, brandFacets)` that builds the **same `NavCategory`
      shape** per D1, with links to `/explore?category=<slug>` / `?department=` /
      `?brands=<slug>`. Static `NAV_CATEGORIES` stays as the loading/error fallback.
- [ ] `layouts/site/navigation/index.tsx` + `megamenu.tsx`: source `NAV_CATEGORIES` from
      `useNavigation()` (+ lazy brand facet on open). Phone text ←
      `phone_primary, phone_secondary`; "Visit Store" href ← `map_url` (fallback
      `STORE_MAP_URL`).
- [ ] `layouts/site/navigation/search.tsx`: the spotlight actions follow the live nav.
      As the user types (≥2 chars, debounced), add autocomplete groups: Products →
      product page, Categories → `/explore?category=`, Brands → `/explore?brands=`.
      Same `Spotlight` component and props.
- [ ] `layouts/site/index.tsx` footer: phone and email text ← profile (per D5).
      Everything else stays static.
- [ ] `config/contact.ts` + `modules/product/whatsapp.ts`: number ← profile
      `whatsapp_number`, falling back to the env var
- [ ] Verify + commit `[mwi-web/layouts] update: live navigation, search and contact details`

### Phase 3: Home

Change `modules/home/api/products.ts` to use the real hooks. Section components change only
their data import.

- [ ] Hero (`sections/hero/index.tsx`): first slide of `useHeroSlides()`:
  - name = `product.name`, description = `product.short_description`
  - price = `display_price ?? product.price`, strike = `product.compare_at_price`
  - href = productHref, video id = `youtube_video_id`
  - With no slides, use the current constants (D6).
  - `VIDEO_SRC` is built at module scope from `HERO.videoId` today. It moves inside the
    component so it can use the slide's id. The iframe markup is unchanged.
  - The slide's `quote` field has no slot in the current hero → pending.
- [ ] Featured cards (`sections/featured/index.tsx`): `useCollections()` →
      `toFeaturedCollection`. Loading uses the existing skeleton; on empty or error, fall
      back to the static list.
- [ ] Sale (`sections/sale`): per D8, default `public/products/?on_sale=true&ordering=discount&page_size=5`
- [ ] Popular (`sections/popular`): `public/bestsellers/?limit=10`
- [ ] Category (`sections/category`): rail ← `public/products/?category=<tab slug>`
      per D2 (the tab selection actually filters now)
- [ ] Remove the `DUMMY_PRODUCTS` block from `home/api/products.ts`
- [ ] Verify + commit `[mwi-web/home] update: hero, collections and rails from the API`

### Phase 4: Explore + featured collection pages

- [ ] `modules/explore/api/products.ts`: `useProductsList` calls `fetchProducts` with
      `include_facets=true`, `page_size=PAGE_SIZE`, and maps `{rows, meta}` →
      `{ items, total: meta.count, page, pageSize }` (the existing response type). Delete
      `DUMMY_PRODUCTS`.
- [ ] Filter state → query, in a new `explore.utils.ts`:
  - brands → `brands` (slugs)
  - categories → `category` (D3)
  - colors → `values` (swatch attribute value ids)
  - releaseYears → `release_years`
  - processors/ram/storage → `values` (D4)
  - priceRange → `price_min/price_max`, sent only when moved off `[0, PRICE_MAX]`
  - sort map → `newest|price_asc|price_desc|rating|popular`
  - search → `q`
- [ ] `modules/explore/types.ts`: `FILTER_OPTIONS` stops being a static export and is
      built from `meta.facets` + navigation by `toFilterOptions()` (same object shape:
      `brands[]`, `categories[]`, `colors[{name,hex}]`, `releaseYears[]`, `processors[]`,
      `ram[]`, `storage[]`). Option values carry slug/id; labels are unchanged.
- [ ] `ExploreFiltersPanel.tsx`: read options from a new `options` prop instead of the
      import. **Only the data reference changes**; the JSX loops stay identical.
- [ ] `modules/explore/index.tsx`: also read `category`, `department` and `brands` from
      the URL (the nav links now send them), keeping `q`/`brand` working
- [ ] An out-of-range page renders as empty (`listTolerant` already does this);
      `VALIDATION_ERROR` behaves as an empty result rather than a crash
- [ ] `modules/featured/api/collections.ts`:
      `useFeaturedCollection` ← `content/public/collections/<slug>/` (404 → `null` → the
      existing "no longer available" branch). `useCollectionProducts` ← the same listing
      with `collection=<slug>`; it omits `ordering` while the toolbar is on its default,
      so the collection keeps its curated order.
- [ ] `modules/featured/types.ts`: keep the `FeaturedCollection` interface; the static
      array is kept only as the home-card fallback (Phase 3)
- [ ] Verify + commit `[mwi-web/explore] update: listing, facets and collections from the API`

### Phase 5: Product detail

- [ ] `modules/product/index.tsx`: slug ← `useParams().id` instead of the hard-coded
      string. Data ← `useProductDetail(slug)` → `toProductData`. A 404 goes to the existing
      `notFound()`; any other error is re-thrown (D9). Related strip ← `detail.related` →
      `toCardProduct` (drops the `usePopularProducts` borrow). Fire `recordProductView`
      once per slug (a `useMutation`, guarded so React strict-mode double-mount doesn't
      count twice).
- [ ] `modules/product/product.api.ts`: delete the fixture object; re-export the adapter-
      backed fetch
- [ ] `PropProductData` field map (type unchanged). Fields marked pending go in the
      pending file.

| UI field                                          | Source                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `id`, `shortName`                                 | `id`, `name`                                                                                           |
| `fullName`                                        | `short_description` (fallback `name`)                                                                  |
| `productCode`                                     | default variant `sku`                                                                                  |
| `offerCode`                                       | default variant `deal.code` (campaign code), else omitted                                              |
| `brand`, `brandLogo`                              | `brand.name`, `mediaUrl(brand.logo_url)`                                                               |
| `breadcrumbs`                                     | department → category chain from cached navigation via `category_slug`, links to `/explore?…`          |
| `images`                                          | `galleryFor(images, defaultVariant)` → `mediaUrl(url + ?w=1024)`                                       |
| `colorOptions`                                    | distinct `coordinates` with `display_as: "swatch"` → `{ name: value, hex: swatch_hex }`                |
| `price`, `mrp`, `currency`                        | `deal.price ?? price`; `compare_at_price` (or the regular price under a deal); en-IN formatted; `"रु"` |
| `dealEndsAt`                                      | `deal.ends_at` (drives the existing `Countdown`)                                                       |
| `inStock`                                         | default variant `availability !== "out_of_stock"`                                                      |
| `rating`, `reviewCount`                           | `rating_average ?? 0`, `rating_count`                                                                  |
| `videoUrl`                                        | `video_url` (falls back to the hero reel as it does today)                                             |
| `specHighlights`                                  | `attributes[]` → `{ label: attribute, value: value + unit }`                                           |
| `specifications`                                  | `specifications[]` ordered by group/display_order → `{ label, value }`                                 |
| `vatInclusive`                                    | `true` (prices are VAT-inclusive by contract)                                                          |
| `freeShipping`, `ratingAudience/Emojis/Breakdown` | **no source**: keep today's values (D7), pending                                                       |

- [ ] Verify + commit `[mwi-web/product] update: product detail from the API`

### Phase 6: New screens — FAQ and Blog

Built in the storefront's own vocabulary: `Section` / `SectionHeading`, `Reveal`, the
`TYPE` / `SPACING` / `GRID` / `MEDIA` tokens, the page header pattern from `/explore` (big
title + muted second phrase), and Mantine via `@peppermint/ui`. No new tokens, no new
colours.

**Data (`modules/content/`, extends Phase 1)**

- [ ] `content.types.ts`:
  - `FaqItem { id, question, answer, topic }`
  - `BlogCard { slug, title, excerpt, cover_image_url, author_name, published_at, published_at_bs }`
  - `BlogPost` = `BlogCard` + `{ body, seo_title, seo_description }`
- [ ] `content.api.ts`: `fetchFaq()` (`listAll`), `fetchBlogPosts({ page })`
      (`listTolerant`, page size 12), `fetchBlogPost(slug)` (`get`)
- [ ] `content.keys.ts` / `content.hooks.ts`: `useFaq` (1h stale), `useBlogPosts(page)`
      (`keepPreviousData`), `useBlogPost(slug)` (`retry: false`, so a 404 resolves fast)
- [ ] `content.utils.ts`: `groupFaqByTopic`. It groups in the order topics first appear,
      compares topics as exact text, and puts the `topic: ""` items last with no heading.
- [ ] Fixtures for all three, so fixtures mode keeps working

**Shared**

- [ ] `pnpm --filter mwi-web add react-markdown remark-gfm` (D11)
- [ ] `components/Markdown/index.tsx` (+ `Markdown.module.css` only if needed): wraps
      `react-markdown` in Mantine `TypographyStylesProvider`. GFM is on and raw HTML is
      off. External links open in a new tab.
- [ ] Routes (thin, like the existing ones): `app/(site)/faq/page.tsx`,
      `app/(site)/blog/page.tsx`, `app/(site)/blog/[slug]/page.tsx`. The static `blog`
      segment wins over the catch-all product route `/[group]/[id]`, so `/blog/<slug>`
      never reaches the product page.
- [ ] Nav entry points per D10

**`/faq` → `modules/faq/` (`ModuleFaq`)**

- [ ] Header: "frequently asked" + muted "questions." (same layout as `/explore`)
- [ ] One block per topic: the topic as a `SectionHeading`, then a Mantine `Accordion` of
      questions. The question is plain text and the answer is `<Markdown>`.
- [ ] States:
  - loading: accordion-row skeletons
  - empty: "No questions yet." plus the store phone/email from the company profile
  - error: a short message with a retry button
- [ ] Accessibility: Accordion gives button/region semantics. `id`-based anchors
      (`/faq#<id>`) let staff link to a single answer.

**`/blog` → `modules/blog/` (`ModuleBlog`)**

- [ ] Header: "the blog" + muted "stories & guides."
- [ ] Grid of post cards (`GRID.railCols`), each card a link to `/blog/<slug>`:
  - cover image (`mediaUrl`, `fit="cover"`, a neutral placeholder when there is no
    cover)
  - date in AD with the BS twin (`lib/bs.ts` `formatBoth`)
  - title, and the excerpt clamped to 3 lines
  - author
- [ ] Pagination below the grid, the same component and placement as explore. The page
      lives in `?page=`. An out-of-range page renders as empty.
- [ ] States:
  - loading: card skeletons in the grid
  - empty: "No posts yet."
  - error: a message with a retry button

**`/blog/<slug>` → `modules/blog/pages/post/` (`ModuleBlogPost`)**

- [ ] Narrow reading column (`Container size="sm"`), with a "Back to Blog" button styled
      like the product page's "Back to Explore"
- [ ] Title (`TYPE.pageTitle`), then the byline: author · AD date (BS date)
- [ ] Cover image full width when present. Its alt text is the post title, because the
      backend has no alt text field.
- [ ] Body as `<Markdown>`
- [ ] A `404` calls `notFound()`; any other error shows the error message with retry
- [ ] Loading: title, byline and paragraph skeletons

- [ ] Verify: format + check-types + lint + build; run through all three routes with real
      data, empty data, and the backend down
- [ ] Commit `[mwi-web/content] add: FAQ and blog screens`

### Phase 7: Pending file, docs, final verification

- [ ] Write `apps/mwi-web/pending-integration.md` (§4 below, finalised with D1–D11 outcomes)
- [ ] `apps/mwi-web/docs/CONTRACT.md`: add a row each for `content` (hero, collections, FAQ, blog) and
      `promotions` (public routes) and note that the `mwi-admin/docs/backend` intake is stale
      (2026-09-14). No other doc changes.
- [ ] Decide fate of `lib/mode.ts` fixtures: keep the seam (fixtures updated in Phase 1)
- [ ] `pnpm format && pnpm --filter mwi-web check-types && pnpm --filter mwi-web lint && pnpm --filter mwi-web build`
- [ ] Manual pass against the live backend: `/`, `/explore` (search, each filter,
      sort, paging), a `/featured/<slug>`, a product with variants and a deal, an unknown
      slug (404), and backend down (error/skeleton states)
- [ ] Throttle check: browse quickly for a minute and confirm no `429 RATE_LIMIT_EXCEEDED`
      in the network tab (120/min/IP is shared by everyone behind one NAT)
- [ ] Confirm the fixtures mode still runs (`NEXT_PUBLIC_USE_FIXTURES=true`)
- [ ] Commit, push the branch, then ask whether you want a review

**Request budget note:** home now costs about 7 `storefront_read` calls on first load
(navigation, profile, hero, collections, sale, bestsellers, category rail), against
120/min/IP. Taxonomy, profile, hero and collections are cached for 1 hour, so repeat
navigation costs only the rails.

---

## 4. Draft of `pending-integration.md`

**A. UI that exists, but has no API behind it (kept static, unchanged)**

1. Home "difference" cards (free shipping, genuine products, …): no store-promises endpoint
2. Legal fine print `TERMS_TEXT` (site layout and the unused `HomeQuickLinks`): no
   matching content; it could become a `content/public/pages/<slug>` body later
3. Footer: "Talk to experts…" copy, background image, copyright line, and social links'
   hrefs (D5)
4. Megamenu "More from {dept}" service links (Trade In, Servicing, …) (D1)
5. Home category tab list and emoji icons (D2)
6. Home sale subtitle "Five deals, live until Sunday": static copy (campaign `ends_at`
   exists, but changing copy is a design change)
7. Product page: "FREE SHIPPING AVAILABLE", rating audience/emoji/use-case breakdown
8. Hero: a single slide is shown; the API returns up to 20 (a carousel would be new UI).
   The slide's `quote` text has no slot.
9. Home rails, explore and featured have **no error state in the UI**; only loading and
   data are rendered. On a failed call they show an empty grid. An error state would be
   new UI.
10. No `error.tsx` exists, so a failed product page shows Next's unstyled default error
    (D9)
11. SEO: no page sets `<title>`/meta. The API provides `meta_title`/`meta_description`
    on products, categories and brands, and `seo_*` on collections, pages and blog;
    `generateMetadata` would be new code in `app/` files

**B. API exists, but the UI behaviour doesn't fit it**

12. Explore "Categories" is multi-select, but the API takes one `category` (D3)
13. Processor/RAM/Storage facets only exist under a category scope and depend on
    admin-defined attribute codes (D4)
14. The price slider max is fixed at 600,000; the API gives a live `facets.price.max`
15. Product colour swatches don't switch the variant (no variant picker in the UI), so
    price, SKU and stock always show the default variant

**C. Documentation drift**

16. The tracked contract intake (`apps/mwi-admin/docs/backend/`) predates backend
    0.2–0.4 and lacks `content`, `promotions` and `notifications`
