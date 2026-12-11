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

- [x] Editor form types, value mapping, schema
- [x] Save orchestrator (`products.save.ts`)
- [x] Editor context + shell (header, grid, save bar)

## Phase 2 — Cards

- [x] Details · Search listing
- [x] Organisation · Filters · Warranty · Status
- [x] Media
- [x] Variants / Pricing
- [x] Specifications · Related

## Phase 3 — Wire and remove

- [x] `/new` and `/[id]` pages on the editor
- [x] Remove the tab components and dead constants/types
- [x] Module `docs/AI.md`, app `docs/AI.md`, `forms.md` note

## Phase 4 — Verify

- [x] `pnpm format` · `check-types` · `lint`
- [x] Commit, push
- [ ] Owner looks at the rendered page (not yet seen in a browser)
