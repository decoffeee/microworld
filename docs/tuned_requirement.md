# Mojito — Brief board — Tuned Requirements

> Format: mint-module-builder v1
> Generated: 2026-09-03
> Design source: the "Brief Explorations" canvas, direction **B · Focus** in the bit language
> (light and dark). Decisions below were confirmed at the `/design-decisions` gate.

## Project Overview

Mojito is a PR / media-intelligence admin. The Brief is its signed-in landing page: the
daily synthesis for one watched subject. Today the route renders one word ("Home"); this
build replaces it with the Focus board — one hero figure, one signal to read first, the
stories in one line each, and a statistical layer beneath — and moves the whole app's
theme to the board's monochrome bit language.

---

## Module Breakdown

| #   | Module | Type              | Route | Template / Approach                           | Depends on | Parallel-safe? |
| --- | ------ | ----------------- | ----- | --------------------------------------------- | ---------- | -------------- |
| 1   | Brief  | `[NOT_CONTAINED]` | `/`   | Plain Next.js page — no shell, one `useQuery` | Theme (P1) | inline         |

**Type key:** `[NOT_CONTAINED]` — reporting page, no admin shell.

Not a module, but a phase of the same build: **Theme** — an app-level Mantine override
(`config/theme/theme.mantine.ts`), the ground (`config/theme/surface.ts`), and the two
fonts loaded in `root-layout.tsx`. It lands first because the module's tokens read from it.

---

## Reuse Map

### Must reuse

| Asset                                                                                        | Path                                                                 | Used for                                                  |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------- |
| `ModuleErrorBoundary`                                                                        | `@peppermint/admin`                                                  | module-level boundary, `resetKeys`                        |
| `createQueryKeys`                                                                            | `@peppermint/admin`                                                  | `briefKeys` — array-form keys                             |
| `useQuery`                                                                                   | `@tanstack/react-query`                                              | the one read                                              |
| `useReducedMotion`, `Skeleton`, `Text`, `Group`, `Stack`, `Box`, `Table`, `Button`, `Anchor` | `@peppermint/ui`                                                     | all UI                                                    |
| Phosphor icons                                                                               | `@peppermint/ui/icons`                                               | glyphs; `aria-label` on every meaningful one              |
| `AppWrapper` `theme` prop                                                                    | `layouts/root-layout/components/app-providers/app-providers.tsx`     | merges the Mojito override on top of `peppermintTheme`    |
| `ADMIN_SURFACE`                                                                              | `apps/mojito-app/config/theme/surface.ts`                            | the ground — rewritten, same export, same consumer        |
| Fixture-seam pattern                                                                         | `apps/mojito-app/modules/core/auth/auth.api.ts` + `auth.fixtures.ts` | `brief.api.ts` / `brief.fixtures.ts` follow it exactly    |
| Not-Contained reference                                                                      | `apps/gunaso/modules/core/dashboard/`                                | per-tile state frame, deterministic seeded fixtures, docs |

### Must not rebuild

- `AdminShell` chrome, breadcrumbs, navigation — untouched; the theme moves them.
- `MojitoMark`, `BrandSplash`, `ColorSchemeToggle` — untouched.
- No Mantine chart (`@peppermint/ui/charts`) is used: every chart on the board is a
  count of squares, drawn as inline SVG inside the module. That is the design, not a
  workaround; document it in the module AI map.

### Build sequence

- **Phase 1 (theme)** — inline, before the module.
- **Phase 2 (module core)** and **Phase 3 (statistical layer)** — inline, sequential;
  one module, so no `module-builder` dispatch (`.claude/PARALLEL.md` §1).

---

## Module: Brief `[NOT_CONTAINED]`

**Type**: `[NOT_CONTAINED]`
**Route**: `/` (inside the `(admin)` group — behind the auth gate)
**Description**: the daily synthesis for one watched subject, led by net sentiment, with
the one signal to read first and the statistics underneath.

### Frame (from `/design-decisions`)

- **Job:** "How is our subject doing this morning, and what is the one thing to read first?"
- **Audience:** a PR analyst, desktop, first thing every working day; reads for minutes, acts elsewhere.
- **Entity:** the brief snapshot — one computed read, not a REST collection.
- **Tone:** calm, exact, slightly instrument-like. One red, and it means bad or urgent.
- **Hierarchy:** page anchor = the net-sentiment hero figure. Local anchors: the signal
  headline (region 2), the recall lane in the volume chart (region 4). The stats strip is
  deliberately even-weighted so it never competes with the hero.
- **Primary action:** "Open the story" on the signal. Rendered as a link only once a
  `/stories/<id>` route exists (`STORY_HREF` constant, `undefined` today — the
  `TERMS_HREF` precedent in the auth module). "Start an assessment" is secondary and quiet.
- **Pattern:** `DESIGN.md` Part 5C Dashboard — time range + freshness, key indicators with
  context, the exception first, trends only where they drive a decision.

### Page Content (I)

Top to bottom, one query feeds all of it:

| #   | Region               | What it shows                                                                                                                                                             | Feeds from              |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1   | Controls row         | Live pill (collected-to time), subject pill, range pills **30D · 7D · 24H** (30D selected; 7D/24H disabled with a tooltip "Ranges arrive with the API") · edition eyebrow | `snapshot.meta`         |
| 2   | Hero                 | Net sentiment as a dot-matrix figure (red when negative), one-line reason, 30-day step chart with a dotted zero rule and the drop segment in red, one annotation          | `snapshot.net`          |
| 3   | Signal               | Eyebrow with glyph, headline, two-line reading, press-vs-social two-step chart labelled at line end, primary + secondary action                                           | `snapshot.signal`       |
| 4   | Story spines         | Six rounded cards: bit split + net, name, bit sparkline (red when net negative), 24h mentions in dot-matrix, velocity delta                                               | `snapshot.stories`      |
| 5   | Stat strip           | Six tiles: reach, items, share of voice, mean score, press·social gap, forecast Brier                                                                                     | `snapshot.stats`        |
| 6   | Daily volume         | 30 stacked bit columns (negative red / neutral grey / positive ink), cell = 12 items, four readings under it                                                              | `snapshot.dailyVolume`  |
| 7   | Score distribution   | Dot histogram −1…+1 in 20 bins, mean solid stem, median dashed, one-sentence reading                                                                                      | `snapshot.distribution` |
| 8   | Channel × day        | Dot heatmap, 5 channels × 7 days; size and grey step scale together                                                                                                       | `snapshot.channels`     |
| 9   | Share of voice       | Four ranked bit bars; leader in ink, rest in grey; leader's delta red when the gain is bad news                                                                           | `snapshot.shareOfVoice` |
| 10  | Hour of day          | 24 columns: today (ink) over 7-day mean (grey); flagged hours red                                                                                                         | `snapshot.hourly`       |
| 11  | Top sources          | Table semantics: name, type, items, reach, tone strip; a quiet source greys out and carries a red tag                                                                     | `snapshot.sources`      |
| 12  | Forecast calibration | Square plot forecast vs observed, Brier, resolved count, one-line reading                                                                                                 | `snapshot.calibration`  |
| 13  | Freshness line       | Collected-to, compiled-at, item counts, sources missing; Method / Coverage as text until routes exist                                                                     | `snapshot.meta`         |

**Charts:** all inline SVG, `shape-rendering: crispEdges`, drawn from squares. Text never
wears a data colour; identity comes from the mark beside it. Every chart with ≥2 series
has a legend; single-series charts are named by their heading.

**Fonts:** figures in Doto (`--font-doto`), labels/eyebrows in Geist Mono (`--font-mono`),
prose in the app body font. Both loaded in `root-layout.tsx` via `next/font/google`.

### Data (I — fetched)

One read: `GET /brief/?subject=<id>&range=30d` → `BriefSnapshot` (proposal — no backend
docs exist; `docs/api-contracts/brief.md` records it as a proposal). `brief.api.ts` holds
the real signature with a fixture body; `brief.fixtures.ts` is deterministic (seeded) and
unflattering (the recall days overflow a naive scale, one source is quiet, one forecast is
wrong). Query key: `briefKeys.detail("30d")`. `staleTime` 60 s.

### UI States

| State             | Behaviour                                                                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading           | Skeleton of the board's shape: the hero block, the signal block, six spine placeholders, then bars. No spinner.                                       |
| Request failed    | One recoverable message in place of the board ("Couldn't compile the brief.") with a **Try again** button (refetch).                                  |
| Empty             | `snapshot.stories.length === 0` → "No stories yet for this watch. The brief fills in as the first items arrive." with the freshness line still shown. |
| Success           | The board.                                                                                                                                            |
| Partial           | Sections that can be empty individually (sources, calibration) render their own "nothing yet" line inside the region — never a blank box.             |
| Permission denied | N/A — no roles exist in the app.                                                                                                                      |
| Read-only         | N/A — the page mutates nothing.                                                                                                                       |
| Pending mutation  | N/A.                                                                                                                                                  |
| Reduced motion    | No entry animation is planned; if one is added later it must check `useReducedMotion`.                                                                |

### Error → UI Behavior

| Error            | UI                                                                  |
| ---------------- | ------------------------------------------------------------------- |
| network / 5xx    | request-failed state above; error message from `getApiErrorMessage` |
| 401              | handled by `lib/api.ts` (`onAuthFailure` → `/sign-in`)              |
| 404 (no subject) | rendered as the empty state — the watch exists but has no data yet  |

### Field → API Mapping

Read-only; no form. The snapshot's field names are the API proposal in
`docs/api-contracts/brief.md`; `brief.types.ts` is the single owner of the shape.

### Permissions

None — any signed-in user. The route sits inside `(admin)` so the auth gate applies.

### Post-success Navigation

None — the page is the destination. Links out (`Open the story`, `Method`, `Coverage`,
`All sources`) render as text until their routes exist.

### Responsive

Desktop-first analytics page. Below `md` the spine strip scrolls horizontally, the
two- and three-column stat rows stack, and the hero chart drops under the figure.
Minimum supported width 768 px; nothing overflows horizontally at 375 px.

### Theme phase (app-wide, confirmed at the gate)

- `primaryColor` → a monochrome ramp (Mantine `gray` re-cut so shade 6 is near-ink in light and
  near-paper in dark), `primaryShade { light: 8, dark: 2 }`; `autoContrast` stays.
- Red stays the app's `red` ramp; it is used only by the module and by Mantine's own error states.
- `defaultRadius` → `xl` for pills; `Button`/`Badge` default radius `xl`.
- Fonts: `fontFamily` unchanged (Stack Sans); `--font-doto` and `--font-mono` added as CSS
  variables for the Brief only.
- Ground: `ADMIN_SURFACE` becomes the flat off-white / near-black with a 14 px dot grid
  (`radial-gradient`) in both schemes — still one string, still `light-dark()`.
- The auth door keeps its two-plane ground; it only inherits the primary colour.
