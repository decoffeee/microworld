# mwi-admin product editor — one-page create/edit (Tier 2)

Branch: `dev/mwi-admin-product-editor` (from `dev/mwi-admin-rebuild`), worktree
`../microworld-product-editor`. Requirements:
`apps/mwi-admin/docs/requirements/product-editor.md`.

## Phase 0 — Setup and decisions

- [x] Worktree + branch
- [x] Round 1 (shape, save model, create flow, variants)
- [x] Round 2 (opening stock, alt text, slug, list scope)
- [x] Requirements doc

## Phase 1 — Editor foundation

- [ ] Editor form types, value mapping, schema
- [ ] Save orchestrator (`products.save.ts`)
- [ ] Editor context + shell (header, grid, save bar)

## Phase 2 — Cards

- [ ] Details · Search listing
- [ ] Organisation · Filters · Warranty · Status
- [ ] Media
- [ ] Variants / Pricing
- [ ] Specifications · Related

## Phase 3 — Wire and remove

- [ ] `/new` and `/[id]` pages on the editor
- [ ] Remove the tab components and dead constants/types
- [ ] Module `docs/AI.md`, app `docs/AI.md`, `forms.md` note

## Phase 4 — Verify

- [ ] `pnpm format` · `check-types` · `lint`
- [ ] Commit, push
