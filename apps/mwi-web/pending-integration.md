# Pending integration — `mwi-web`

What the live API integration (`dev/mwi-web-live-integration`, backend v0.4.0 + Unreleased)
left as it was, and why. The rule was **no frontend or design change**: where the API could
not feed something, or where feeding it would need new UI, the storefront keeps its current
behaviour and the gap is listed here. Decisions D1–D11 are in `plan-to-do.md` §2.

Out of scope by decision, so not listed: sign-in/register, account, cart, checkout, orders,
wishlist, reviews, and everything that depends on them.

Backend-side work (seed data, missing categories) is in [`updates-backend.md`](./updates-backend.md).

## A. UI with no API behind it (kept as it was)

1. **Home "difference" cards** (free shipping, genuine products, …): no store-promises endpoint.
2. ~~**Legal fine print** (`TERMS_TEXT` in the site layout)~~ — **removed 2026-12-12**
   (`dev/mwi-web-stress-fixes`): it was Apple Card / AirPods placeholder copy shown on every
   page. The unused `HomeQuickLinks` still carries a copy. Real store terms, when wanted,
   could be a `content/public/pages/<slug>` body.
3. **Footer**: the "Talk to experts…" copy, background image and copyright line are static.
   The Instagram / Facebook / WhatsApp / Google Map labels stay unlinked text (D5); the profile
   has `instagram_url`, `facebook_url`, `whatsapp_number` and `map_url` for when links are wanted.
4. **Megamenu "More from {department}"** service links (Trade In, Servicing, …): no backend
   source (D1). The column appears only for a department whose name or slug matches a built-in
   menu entry. None of the seeded departments match, so it is absent.
5. ~~**Home category tabs and their emoji icons** (D2)~~ — **resolved 2026-12-12**
   (`dev/home-category-tabs`): the tabs are the categories staff pin in `mwi-admin` →
   Storefront › Home browse (content 1.4.0, `public/home-sections/`). A tab shows the
   category's image and the staff label; its rail is the backend's top 16 for the category,
   every brand (no `brands=apple` scope, no emoji icons).
6. ~~**Home sale subtitle** "Five deals, live until Sunday." is static copy.~~ — **resolved
   2026-12-12** (`dev/mwi-web-campaign-deals`): see 26.
7. **Product page**: "FREE SHIPPING AVAILABLE" has no field and stays on (D7). Rating
   audience, emojis and use-case breakdown have no source and are not rendered anywhere, so
   they are left empty.
8. **Hero**: shows the first live slide only. A carousel of up to 20 slides would be new UI.
   The slide's `quote` has no slot. `display_price` is shown only as the strike-through when it
   is higher than the price paid; a lower one has no slot. With no live slide, the built-in
   feature shows (D6), and its link (`/product/asus-zenbook-a14-ux3407`) 404s against real data.
9. **No error state on home rails**: a failed read shows an empty rail. Explore and collection
   grids, the collection header and the product page show `LoadError` with a retry since
   2026-12-12 (`dev/mwi-web-stress-fixes`); browser requests time out after 10 s.
10. **No `error.tsx`**: a product page that fails with anything other than a 404 is re-thrown
    to Next's default error screen (D9).
11. ~~**SEO**~~ — **resolved 2026-12-12** (`dev/mwi-web-seo-ssr`): every route renders on
    the server per request with its data, and carries a title, description, canonical URL
    and Open Graph tags (products: `meta_title` / `meta_description`; posts: `seo_title` /
    `seo_description`; collections: `page_title` / `description` — the public collection
    has no SEO fields). Products add schema.org `Product` JSON-LD; search results are
    `noindex` and disallowed in `/robots.txt`; `/sitemap.xml` exists. An unknown product or
    post answers 404. Still open: category and brand `meta_*` are unused (no listing header,
    item 28); the sitemap lists at most 5,000 products and 240 posts (a request budget against
    the single-IP throttle) and needs `generateSitemaps` splitting past that; a failed
    non-404 product read renders a 200 skeleton (no 503) — see item 10.
12. **Built-in demo collections** (kept as the fallback, by decision): with no live collection,
    home shows the four built-in featured cards. Their `/featured/<slug>` pages show the built-in
    header over an **unscoped** catalogue grid, because there is no collection to scope by.
13. **Built-in nav menus**: while navigation loads, or if it fails or is empty, the nav shows
    the built-in `NAV_CATEGORIES`. Their links search by text (`?q=`) and brand name (`?brand=`).
14. **Product page loading** is still the plain "Loading ..." text it was. Since server
    rendering it shows only when the server read failed or timed out (2.5 s) and the
    browser is fetching the product itself.
    14a. **404 page** (`modules/not-found`, 2026-12-12): branded, inside the site nav and
    footer. Unmatched URLs get it server-rendered; an unknown product or post (a thrown
    `notFound()`) gets the 404 status, title and `noindex` with a body the browser renders —
    Next 16's error recovery has no server-side boundary. Not checked in a real browser.
15. **Blog, page past the end**: shows "No posts yet." with no pagination to step back.

## B. API exists, but the current UI does not fit it

16. **Explore "Categories"** is multi-select; the API takes one `category`. The most recently
    ticked category is sent (D3).
17. **Processor / RAM / Storage** filters list the `processor`, `ram` and `storage` attribute
    facets (D4; codes confirmed against the backend seed). They are empty unless the listing has
    a single product type (a category is ticked, or every result shares a type). `processor` exists
    on laptops only. The numeric ranges (`attr.<code>_min` / `_max`) are not used.
18. **Price slider** max is fixed at 600,000; the API gives a live `facets.price.max`.
19. **No variant picker**: price, SKU, stock, deal and offer code always describe the default
    variant. Colour swatches on the product page don't switch variant.
20. **Cards show the default variant's price**, not "from `price_min`", even on a price-sorted grid.
21. **Collection page sort**: while the toolbar shows its default ("Newest"), the grid keeps the
    collection's curated order. Only another choice sends `ordering`. The menu has no "Curated"
    option, so a collection's real newest-first order cannot be picked: choosing "Newest" again
    is the default. A "Curated" entry in the toolbar would fix it.
22. **`?department=`** from a nav link has no filter-panel control. It scopes the listing until a
    category is ticked.
23. **Release years**: the API accepts at most 10; ticking more gives a validation error, which
    shows as an empty grid.
24. **Products with no active variant** (`price: null`) are left out of grids and rails, because
    the card needs a price.
25. **Colour values with no `swatch_hex`** have nothing to draw. They are missing from the colour
    filter and from card dots.
26. ~~**Deals strip**~~ — **resolved 2026-12-12** (`dev/mwi-web-campaign-deals`, promotions
    1.2.0): while a campaign is live the home strip is that campaign — name, headline, banner
    (`SPACING.bannerH`, cover), description, countdown to `ends_at`, and its products from
    `public/campaigns/<code>/products/`. With none live it falls back to the discount rail
    (`on_sale=true&ordering=discount`, D8) under neutral copy.
27. **Profile fields not shown**: opening hours / `is_open_now`, address, logos, PAN / VAT,
    `traffic_note`. Only phones, email, map link and WhatsApp number are used.
28. **Listing headers**: the brand detail endpoint and category `description` / `image_url` (a
    filtered listing's header) are not used. Explore keeps its own header.
29. **Popular picks with no sales**: the contract says to hide the bestseller strip when it is `[]`.
    Hiding it would change the page, so the rail falls back to the most-viewed listing
    (`ordering=popular`).

## C. Documentation drift

30. The tracked contract intake (`apps/mwi-admin/docs/backend/`, 2026-09-14) predates backend
    0.2–0.4 and lacks `content`, `promotions` and `notifications`. This integration was built from
    the backend's own docs (`.backend/backend/<app>/docs/`).
31. `docs/CONTRACT.md` § Media still says there are no resize parameters. Product images now take
    `?w=320|640|1024` (`lib/media.ts`).
