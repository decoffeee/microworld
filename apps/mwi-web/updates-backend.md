# Backend updates needed by `mwi-web`

The storefront now reads all its catalogue and content data from the API (backend v0.4.0 +
Unreleased, `5a2e002`). The items below are on the backend side. Until they are done, the
storefront shows its built-in demo content in those places (see `pending-integration.md`,
items 8, 12 and 13).

## To do

- [ ] **Seed content demo data.** `seed_demo_data` covers staff, company, catalogue, customers
      and orders, but there is no `seed_demo_content`. Add:
  - [ ] at least one live **hero slide** (with a YouTube link and a `display_price`) on a
        seeded product. Without one, home shows the built-in hero.
  - [ ] one or two live **collections** with items, a card image and a header image, plus
        colours. Without them, home shows the built-in featured cards.
  - [ ] **FAQ** items across two or three topics, plus one with no topic, with Markdown answers
        (a link, a table). Without them, `/faq` shows its empty state.
  - [ ] a few **blog posts**, one with a cover and one without, with Markdown bodies. Without
        them, `/blog` shows its empty state.
- [ ] **Seed promotions demo data.** There is no `seed_demo_promotions`. A live campaign covering
      a few seeded variants makes deals appear: the deal price and strike-through on cards, the
      product page countdown, and the WhatsApp "Offer Code" line.
- [ ] **Seed swatch data.** The seeded `colour` attributes have no `display_as: swatch` and their
      values no `swatch_hex`. Cards therefore show no colour dots, and the explore colour filter
      and product colour options are empty.
- [ ] **Categories for the home category tabs** (product decision, D2). Only Mac, iPhone, iPad and
      AirPods map to a seeded category (`laptops`, `smartphones`, `tablets`, `wireless-earbuds`,
      each with `brands=apple`). Apple Watch, Apple Vision Pro, AirTag, Apple TV 4K, HomePod,
      Accessories and Apple Gift Card need categories, or the tabs should be revised.
- [ ] **`.env.development.example`**: the backend README's quick start copies it, but it does not
      exist in the repository.

## Worth considering

- **Megamenu service links** ("More from {department}": Trade In, Servicing, Bulk Orders, …).
  These have no backend source. A per-department link list (in `content`, for example) would let
  staff edit them.
- **"Store promises"** (the home "difference" cards) and the **legal fine print** could become
  content pages or a small content block.
