# Watches + Stories — build todo

Plan: `/Users/decoffee/.claude/plans/docs-functional-md-analysing-the-use-jaunty-cerf.md`
Branch: `dev/watches-stories`. Tier 2. Delete this file when the work is done.

## Phase 0 — housekeeping (no review)

- [x] Commit the user's admin-layout / theme / auth WIP as-is on `dev/brief-board`
- [x] Commit the `docs/` tree removal in favour of `docs/functional.md`
- [x] Cut `dev/watches-stories`
- [x] Create this todo

## Phase 1 — the shared bit language (§4)

Commit: `[mojito-app/components] update: promote the bit primitives, tokens and type voices to app level`

- [x] `modules/core/_shared/media.types.ts` — tones, splits, source kinds, signal kinds, channels, `DayVolume`
- [x] `modules/core/_shared/sentiment.ts` — `netOf`, `toneOf`
- [x] `modules/core/_shared/fixture-world.ts` — `WATCH_IDS`, `STORY_IDS`, `SOURCE_IDS`, `seeded`
- [x] `lib/format.ts` — moved formatters + `formatRelative`, `formatDateRange`
- [x] `lib/bit.ts` — `Point`, `stepPath`, `scale`, `cellsFor`, `bitTrail`
- [x] `config/theme/bit.css` — `--brief-*` → `--bit-*`, dark under `[data-mantine-color-scheme="dark"]`
- [x] Import `bit.css` once in `layouts/root-layout/root-layout.tsx`
- [x] `components/bit-type/` — `Figure`, `Mono`, `Eyebrow`, `Heading`, `Caption`
- [x] Promote `bit-spark`, `bit-split`, `bit-columns`, `step-chart`, `dotted-baseline`, `delta`, `pill`, `maybe-link`, `section-heading` to `components/`
- [x] `components/index.ts` barrel
- [x] Brief consumes all of it — `brief.types.ts` imports shared types, `brief.utils.ts` shrinks to `formatStat`, `brief.module.css` keeps only the page grid, class uses become `bit-type` components
- [x] `useAdminBreadcrumbs` prefix match, longest wins, root exact (keep the signed-in address behaviour)
- [x] Update `apps/mojito-app/docs/AI.md` and `modules/core/brief/docs/AI.md`
- [x] Verify: `pnpm format && pnpm check-types && pnpm lint && pnpm build`
- [x] Run the app, check `/` in both schemes — compiles and serves; the rendered
      result is **unverified**, `/visual-review` was not asked for
- [x] Commit; review ask (recommend **dual** — cross-cutting, 20+ files)

## Phase 2 — Watches (§5)

Commit A: `[mojito-app/watches] add: types, contract, fixtures, hooks and the list page`

- [x] `watches.types.ts` — `Watch`, `WatchDetail`, `WatchFormValues`, params/results, `QueryPreview`
- [x] `docs/api-contracts/watches.md`
- [x] `watches.api.ts` — the nine seam functions + go-live docblock
- [x] `watches.fixtures.ts` — five watches on `WATCH_IDS`, deliberately unflattering
- [x] `watches.hooks.ts` — keys, `toWatchListParams`, `useWatch`, `useWatchOptions`, `useEntitySearch`, seven `useAppMutation`s, `usePreviewQuery`
- [x] `watches.columns.tsx` + `watches.tsx` — `DataTableShell`, four tabs, seven columns, row actions
- [x] Commit A

Commit B: `[mojito-app/watches] add: the form, the query preview, the view page and the routes`

- [x] Run `/form-builder` on §5.5 before writing fields
- [x] `watches.schema.ts` + `watches.constants.ts` (`EMPTY_WATCH_FORM`, option lists)
- [x] `components/watch-form-fields/` — three `FormSection`s, no stepper
- [x] `components/entity-picker/`
- [x] `components/query-preview/` — idle / pending / failed / empty / result
- [x] `pages/new/`, `pages/edit/` — `FormWrapper` + `FormShell`, edit `headerHint` from `usage`
- [x] `pages/view/` — header, five-tile strip, query, scope, history, archive confirm
- [x] `modules/core/watches/docs/AI.md`, `index.ts` barrel, the four `app/` routes,
      `@/components/stat-tile` promoted (Stories needs it too), `PauseIcon` added to
      `@peppermint/ui/icons` in its own commit
- [x] Verify; `/design-check` on the module
- [x] Commit B; review ask (recommend **Claude-only**)

## Phase 3 — Stories (§6)

Commit A: `[mojito-app/stories] add: types, contract, fixtures, hooks and the list page`

- [x] `stories.types.ts`, `stories.constants.ts`
- [x] `docs/api-contracts/stories.md`
- [x] `stories.api.ts`, `stories.fixtures.ts` (six Brief story ids + closed + `uk-grocers`)
- [x] `stories.hooks.ts` — keys, `useStory`, `useStoryItems`, rename / override / hide mutations
- [ ] `stories.columns.tsx` + `stories.tsx` — `DataTableShell`, tabs, `?watch=` deep link
- [x] Commit A

Commit B: `[mojito-app/stories] add: the story page — header, strip, charts, sources, signals, items`

- [ ] `pages/view/` — header with inline rename, five tiles
- [ ] `press-social/`, `story-sources/`, `story-signals/`
- [ ] `item-list/`, `item-row/`, `item-sentiment-control/`, `view-states/`
- [ ] `modules/core/stories/docs/AI.md`, `index.ts` barrel
- [ ] Verify; `/design-check`
- [ ] Commit B; review ask (recommend **Claude-only**)

## Phase 4 — wiring the loop (§7)

Commit: `[mojito-app/brief] update: story and watch links go live; app map, contracts and rail comment`

- [ ] `brief.constants.ts` — `STORY_HREF`, `WATCH_HREF`; `meta.watchId` on `BriefMeta` + fixture + contract row
- [ ] `modules/core/index.ts` — export watches, stories
- [ ] Six two-line `app/(admin)/` route files
- [ ] `admin-layout.tsx` — rewrite the stale "there is one page" comment
- [ ] `apps/mojito-app/docs/AI.md` — routes, modules, shared components, state, config, purpose
- [ ] `/verify`, `/update-ai-map`
- [ ] Delete this file, `pnpm format`, push `dev/watches-stories`
