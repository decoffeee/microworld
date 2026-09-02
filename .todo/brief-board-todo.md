# Brief board — build todo

Branch: `dev/brief-board`. Design source: Brief Explorations canvas, direction B
(Focus) in the bit language. Requirements: `docs/tuned_requirement.md`.

## Phase 0 — Plan

- [x] `/design-decisions` framing + Phase 1.5 gate (whole-app theme · Doto + Geist Mono for the Brief · static range)
- [x] `docs/tuned_requirement.md` written
- [x] Commit

## Phase 1 — Theme and fonts (app-wide)

- [x] `config/theme/theme.mantine.ts` — monochrome primary ramp, red as the one accent, radius, font vars
- [x] `config/theme/surface.ts` — dot-grid ground replaces the blue-to-pink wash (both schemes)
- [x] `root-layout.tsx` — Doto + Geist Mono via `next/font/google`, exposed as CSS variables
- [x] `app-providers.tsx` — pass the Mojito theme override to `AppWrapper`
- [x] `pnpm format && pnpm check-types && pnpm lint`
- [x] Commit
- [ ] Review ask (dual recommended — cross-cutting)

## Phase 2 — Brief module core

- [x] `modules/core/brief/brief.types.ts` — the data contract (proposal; no backend docs)
- [x] `brief.fixtures.ts` — deterministic, unflattering stand-in
- [x] `brief.api.ts` — the seam (fixture bodies, live snippets in docblocks)
- [x] `brief.hooks.ts` — `briefKeys`, `useBrief()`
- [x] `brief.constants.ts`, `brief.utils.ts` (formatters, bit geometry)
- [x] `brief.module.css` — page grid, dot-grid ground, the bit type voices
- [x] `components/` — `BitTile` (state frame), `HeroFigure`, `StepChart`, `SignalBlock`, `StorySpine`, `BitSplit`, `BitSpark`
- [x] `brief.tsx` — composes hero → signal → spines with all states
- [x] Wire: `modules/core/index.ts`, `app/(admin)/page.tsx`; delete `modules/core/home`
- [x] `pnpm format && pnpm check-types && pnpm lint`
- [x] Commit
- [ ] Review ask

## Phase 3 — Statistical layer

- [x] `StatStrip` (six tiles)
- [x] `BitColumns` (30-day volume) + `DotHistogram` (score distribution)
- [x] `DotHeatmap` (channel × day) + `ShareOfVoice` (bit bars) + `HourlyColumns`
- [x] `TopSources` (table semantics) + `Calibration` (square plot)
- [x] `FreshnessLine` footer
- [x] `pnpm format && pnpm check-types && pnpm lint`
- [x] Commit
- [ ] Review ask

## Phase 4 — Docs and verify

- [ ] `modules/core/brief/docs/AI.md`
- [ ] `apps/mojito-app/docs/AI.md` — routes, modules, config, design rows
- [ ] `docs/api-contracts/brief.md` — the proposed contract, marked as a proposal
- [ ] `/verify` (types, lint, build, design scan)
- [ ] Commit, push `dev/brief-board`
- [ ] Delete this file
