# AI Map — Brief

**Module type:** `ContainedModule` in the routing sense (one view, one route) —
**Not-Contained** in the build sense: a reporting page, no admin shell, no CRUD.
**Route:** `/` (inside the `(admin)` group, behind the auth gate).
**Export:** `ModuleBrief` from `modules/core/brief`.

## What it is

The signed-in landing page: the daily synthesis for one watched subject. It
answers one question — _how is our subject doing this morning, and what is the
one thing to read first?_ — in that order: a net-sentiment figure (the page
anchor), the signal to read first, the stories in one line each, then the
statistics.

The design is the "B · Focus" direction of the Brief Explorations canvas, in
the product's bit language: dot-matrix figures, mono labels, one red that means
_negative_ or _urgent_, and every chart drawn as a count of squares.

## The one thing to know first

**The read is fixture-backed.** There is no brief endpoint. `brief.api.ts` holds
the real function with a stubbed body; `brief.fixtures.ts` is the stand-in
server. Going live is: replace the body of `fetchBrief` with the `api.get`
snippet in that file's docblock, delete `brief.fixtures.ts`, run
`/sync-api mojito-app brief`, and reconcile `brief.types.ts` against the digest.
Nothing above the API file knows the data is fabricated.

The contract as proposed is recorded in `apps/mojito-app/docs/api-contracts/brief.md`.

## Read by task type

| Task                                 | Read first                | Then inspect                                                        |
| ------------------------------------ | ------------------------- | ------------------------------------------------------------------- |
| Change what the board shows          | this file → Regions       | `brief.tsx`, the region's component folder                          |
| Change a number's format             | —                         | `@/lib/format` — app-level, read by three modules                   |
| Change the data shape                | this file → Data          | `brief.types.ts`, then `brief.fixtures.ts`                          |
| Wire the real API                    | this file → The one thing | `brief.api.ts`                                                      |
| Change a colour, font, or spacing    | this file → Language      | `config/theme/bit.css` (tokens), the component's `.module.css`      |
| Add a chart                          | this file → Charts        | `@/components` → `dotted-baseline`, `step-chart`                    |
| Change a state (loading/error/empty) | this file → States        | `components/board-states`                                           |
| Make a link real                     | this file → Links         | `brief.constants.ts` (`*_HREF`)                                     |
| Make the range control work          | this file → Range         | `brief.constants.ts`, `components/board-controls`, `brief.hooks.ts` |

## Files

| File                 | Holds                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brief.tsx`          | `ModuleBrief`: the boundary, the one query, the state branch, and the region order                                                                  |
| `brief.types.ts`     | The data contract (a proposal — see The one thing)                                                                                                  |
| `brief.constants.ts` | Range options, link targets (`undefined` until routes exist), state copy, stale time                                                                |
| `brief.hooks.ts`     | `briefKeys`, `useBrief(range)`                                                                                                                      |
| `brief.api.ts`       | `fetchBrief` — the integration seam                                                                                                                 |
| `brief.fixtures.ts`  | Deterministic, unflattering stand-in data. Delete when the API lands                                                                                |
| `brief.utils.ts`     | `formatStat` only — the stat strip's rule for a number plus its `StatFormat`. Every other formatter is `@/lib/format`                               |
| `brief.module.css`   | The page grid, and nothing else. Tokens are `config/theme/bit.css`; the type voices are `@/components` → `bit-type`                                 |
| `components/`        | One folder per piece, each `Name.tsx` + `Name.types.ts` + `index.ts` (+ `.module.css`). Only the Brief-shaped ones — the rest are in `@/components` |

## Regions (top to bottom, all fed by one `BriefSnapshot`)

| Region               | Component       | Reads                    |
| -------------------- | --------------- | ------------------------ |
| Controls row         | `BoardControls` | `meta`                   |
| Hero figure + chart  | `HeroFigure`    | `net`                    |
| Signal               | `SignalBlock`   | `signal` (nullable)      |
| Story spines         | `StorySpine` ×n | `stories`                |
| Stat strip           | `StatStrip`     | `stats`                  |
| Daily volume         | `BitColumns`    | `dailyVolume`            |
| Score distribution   | `DotHistogram`  | `distribution`           |
| Channel × day        | `DotHeatmap`    | `channels`               |
| Share of voice       | `ShareOfVoice`  | `shareOfVoice`           |
| Hour of day          | `HourlyColumns` | `hourly`                 |
| Top sources          | `TopSources`    | `sources`, `meta`        |
| Forecast calibration | `Calibration`   | `calibration` (nullable) |
| Freshness line       | `FreshnessLine` | `meta`                   |

Shared pieces, all from `@/components` and none of them the Brief's any more:
`SectionHeading` (every region's first line), the type voices `Figure` / `Mono` /
`Eyebrow` / `Heading` / `Caption`, `Pill`, `Delta`, `MaybeLink`, `BitSplit`,
`BitSpark`, `BitColumns`, `StepChart`, `DottedBaseline`. Their geometry is
`@/lib/bit` and their formatting `@/lib/format`. Watches and Stories read the
same set — a change to one of them is a change to three pages, not to this one.

Shared vocabulary is `@/modules/core/_shared`: `media.types.ts` (`SentimentTone`,
`SentimentSplit`, `SourceKind`, `SignalKind`, `Channel`, `DayVolume`) and
`sentiment.ts` (`netOf`, `toneOf`). `brief.types.ts` imports from it and defines
only what is the Brief's own.

## Charts

Every chart is inline SVG built from `<rect>` cells with `shapeRendering="crispEdges"`.
No `@peppermint/ui/charts` — that is the design, not a shortcut: a chart here is a
count of squares on the same 14px lattice the ground is drawn on.

- Marks take their colour from CSS classes, never from a `fill` attribute — an
  SVG presentation attribute cannot read a custom property.
- Text never wears a data colour. Identity comes from the mark beside it.
- Every chart has a `role="img"` + `aria-label` sentence; a decorative sparkline
  whose numbers are already in text beside it is `aria-hidden`.
- `DottedBaseline` is every chart's axis. `StepChart` draws horizontal and
  vertical steps only — a curve would claim to know what happened between samples.

## Language (tokens and type)

Both the tokens and the voices are **app-level now**, because Watches and
Stories draw in the same language.

`config/theme/bit.css` defines the tokens on `:root` — `--bit-ink` …
`--bit-ink-4`, `--bit-grey`, `--bit-hair`, `--bit-paper`, `--bit-red`, and the
two font stacks — over the `ink` ramp from `config/theme/theme.mantine.ts`, with
the dark values under `[data-mantine-color-scheme="dark"]`. **Not
`light-dark()`**: the CSS pipeline lowers it into fallback variables nothing
defines, and every token written with it came out invalid.

The voices are components in `@/components` → `bit-type`: `Figure` (Doto,
`--font-doto`, from `root-layout.tsx`), `Mono` / `Eyebrow` / `Heading` (Geist
Mono, `--font-mono`) and `Caption` in the app's body font. Components rather than
classes: a global class on a Mantine component is forbidden here, and a voice
kept in one module's `.module.css` either gets imported across a module boundary
or written twice and drifts.

The figure sizes (7rem hero, 1.625rem tile, 1.375rem spine) are each component's
own, passed as `className` — there is no theme step for a dot-matrix figure.

## Links

`STORY_HREF` and `WATCH_HREF` are **live**: every spine opens its story at
`/stories/{id}`, and the subject in the controls row opens the watch the brief is
about at `/watches/{meta.watchId}`. The subject is a `MaybeLink`, not a `Pill` —
it is a lever, and a pill there would be a fact you could click.

`ASSESSMENT_HREF`, `SOURCES_HREF`, `METHOD_HREF` and `COVERAGE_HREF` are still
`undefined`, because those four routes do not exist. `MaybeLink` renders each
label as text until one is set, and setting one is the whole change.

## States

| State           | Where                                                             |
| --------------- | ----------------------------------------------------------------- |
| Loading         | `BoardSkeleton` — the board's shape, no spinner                   |
| Request failed  | `BoardFailure` — one sentence, the API's message, **Try again**   |
| Empty           | `BoardEmpty` when `stories` is empty; controls and freshness stay |
| Partial empties | `TopSources` (no sources), `Calibration` (`null`) say so in place |
| Permission      | N/A — no roles; the `(admin)` gate applies                        |
| Read-only etc.  | N/A — the page mutates nothing                                    |

## Range

Only `30d` is served. `7D` and `24H` are drawn as focusable, inert pills under a
tooltip (`RANGE_DISABLED_REASON`). The selected range is `useState` in
`brief.tsx`; move it to a URL search param the day a second range is served —
STANDARDS.md wants a date range shareable.

## Do not do

- Do not fetch in `useEffect`, and do not add a second query: one read feeds the board.
- Do not import `@peppermint/ui/charts` here — see Charts.
- Do not write `light-dark()` in a `.module.css` — see Language.
- Do not put a hex colour in a component; add a token to `config/theme/bit.css`
  and read it. Do not define a `--bit-*` token in this module.
- Do not put a type voice back into `brief.module.css`. It holds the page grid.
- Do not colour text with `--bit-red`. Red is for marks, the hero figure, a delta
  that is bad news, and the quiet tag — each of which also says so in words.
- Do not link to a route that does not exist; set the `*_HREF` constant when it does.
- Do not hard-code `/stories/…` or `/watches/…` in a component. The two live
  constants are in `brief.constants.ts`, beside the four that are not.
- Do not make `Pill` a `<button>` without an `onClick` — a state and a lever must differ.
