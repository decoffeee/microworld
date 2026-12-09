# mwi-admin rebuild — backend 0.4.0+ (Tier 2)

Branch: `dev/mwi-admin-rebuild`. Single source of truth for this work.

**Round 1 decisions (2026-12-09):**

- Storefront: hero + collections, FAQ + blog, campaigns (deals), policy pages. Coupons out (cart-only).
- Platform kept: sign-in, security, staff accounts, audit log, backups (new).
- Removed (code + routes): orders, customers, reviews, policy registry. Notifications never built.
- Product editor: update in place (tabs), not a guided builder.
- Landing `/`: catalogue-health overview.

**Round 2 decisions (2026-12-10):** Markdown = Write/Preview tabs (adds react-markdown +
remark-gfm); reorder = ↑/↓ buttons (collection items keep drag, one PUT); slugs =
warn + allow; campaigns = publish only from detail, dates locked once ended, warn on
non-default variant, flag dead deals, Draft/Paused labels; identity = backup codes,
forgot password (/reset-password), own profile edit (no email change); audit keeps
orders/customers events. Work happens in worktree `../microworld-admin-rebuild`.

## Phase 0 — Setup

- [x] Branch `dev/mwi-admin-rebuild`
- [x] Round 1 questions answered

## Phase 1 — Contract re-intake (docs only)

- [x] Re-copy consumer contract into `apps/mwi-admin/docs/backend/` (inventory, company, authenticate, audit, core) + add content, promotions, backups; refresh `INTAKE.md`
- [x] Drift digests `docs/api-contracts/<domain>.md` for every kept/new domain
- [x] Delete orders, customers, policy_engine intake + digests

## Phase 2 — Round 2 + requirements

- [x] design-decisions 2.2–2.5 + Phase 3
- [x] Tuner gap analysis (A–M) → one batched interview
- [x] `docs/requirements/mwi-admin-rebuild.md` + /verify 2c
- [x] Commit `[mwi-admin/rebuild] docs: tuned requirements`

## Phase 3 — Remove dropped modules

- [x] /remove-module orders, customers, reviews, policy (routes, nav rows, palette sources, overview consumers, AI map)
- [x] Verify + commit

## Wave 0 — Shared assets

- [x] lib: media, slug, nepal-time, positions; AuthedImage path fix + 404 retry
- [x] components: SlugField, MarkdownField, MediaSlot, ProductPicker, VariantPicker, MoveButtons, WindowFields, LiveState
- [x] deps react-markdown + remark-gfm; superadmin keys regenerated (23)

## Phase 4 — Platform + catalogue contract updates

- [x] Auth / security to current authenticate contract
- [x] Structure (swatches, display_as) / Products / Stock to current inventory contract
- [x] Company profile to current company contract
- [x] Accounts / audit to current contracts
- [x] Verify + commit

## Phase 5 — New modules

- [x] Hero `[CONTAINED]`
- [x] FAQ `[CONTAINED]`
- [x] Collections `[MULTI_PAGE]`
- [x] Blog `[MULTI_PAGE]`
- [x] Policy pages `[MULTI_PAGE]`
- [x] Campaigns `[MULTI_PAGE]`
- [x] Backups `[CONTAINED]`
- [x] Wiring: `app/` re-exports, nav rail, AI maps
- [x] Verify + commit

## Phase 6 — Overview + final

- [x] Catalogue-health overview
- [x] Command palette sources
- [x] /verify (tsc, eslint, next build), commit, push
- [ ] Review ask (PARALLEL.md §7)
