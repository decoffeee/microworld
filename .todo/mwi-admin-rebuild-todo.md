# mwi-admin rebuild — backend 0.4.0+ (Tier 2)

Branch: `dev/mwi-admin-rebuild`. Single source of truth for this work.

**Round 1 decisions (2026-12-09):**

- Storefront: hero + collections, FAQ + blog, campaigns (deals), policy pages. Coupons out (cart-only).
- Platform kept: sign-in, security, staff accounts, audit log, backups (new).
- Removed (code + routes): orders, customers, reviews, policy registry. Notifications never built.
- Product editor: update in place (tabs), not a guided builder.
- Landing `/`: catalogue-health overview.

## Phase 0 — Setup

- [x] Branch `dev/mwi-admin-rebuild`
- [x] Round 1 questions answered

## Phase 1 — Contract re-intake (docs only)

- [ ] Re-copy consumer contract into `apps/mwi-admin/docs/backend/` (inventory, company, authenticate, audit, core) + add content, promotions, backups; refresh `INTAKE.md`
- [ ] Drift digests `docs/api-contracts/<domain>.md` for every kept/new domain
- [ ] Delete orders, customers, policy_engine intake + digests

## Phase 2 — Round 2 + requirements

- [ ] design-decisions 2.2–2.5 + Phase 3
- [ ] Tuner gap analysis (A–M) → one batched interview
- [ ] `docs/requirements/mwi-admin-rebuild.md` + /verify 2c
- [ ] Commit `[mwi-admin/rebuild] docs: tuned requirements`

## Phase 3 — Remove dropped modules

- [ ] /remove-module orders, customers, reviews, policy (routes, nav rows, palette sources, overview consumers, AI map)
- [ ] Verify + commit

## Phase 4 — Platform + catalogue contract updates

- [ ] Auth / security to current authenticate contract
- [ ] Structure (swatches, display_as) / Products / Stock to current inventory contract
- [ ] Company profile to current company contract
- [ ] Accounts / audit to current contracts
- [ ] Verify + commit

## Phase 5 — New modules

- [ ] Hero `[CONTAINED]`
- [ ] FAQ `[CONTAINED]`
- [ ] Collections `[MULTI_PAGE]`
- [ ] Blog `[MULTI_PAGE]`
- [ ] Policy pages `[MULTI_PAGE]`
- [ ] Campaigns `[MULTI_PAGE]`
- [ ] Backups `[CONTAINED]`
- [ ] Wiring: `app/` re-exports, nav rail, AI maps
- [ ] Verify + commit

## Phase 6 — Overview + final

- [ ] Catalogue-health overview
- [ ] Command palette sources
- [ ] /verify, commit, push, review ask
