# mojito-app — Design System

The tokens the product is drawn with, where each one lives in code, and the
rules for using it. Every value here traces to one of three sources and says
which: the **bit language** already in code (`config/theme/theme.mantine.ts`,
`config/theme/bit.css`), a **Mantine default** the shared `peppermintTheme`
carries, or the **Mintwater UX Specification** (`docs/Mintwater — Frontend UX
Specification.md`, Part A) as translated by the confirmed direction brief of
2026-09-06. Nothing here was invented for this file.

Doctrine is `.claude/DESIGN.md`; this app's personality is `./DESIGN.md`;
motion is `./motion-system.md`. Repeated surfaces are `../patterns/`.

---

## 1. Colour

Colour has **three jobs** in this product and each job has one palette. A
colour never does a second job.

| Job                                                       | Palette                                                                           | Tokens                                                                                                                       | Home in code                                                       |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Ink** — chrome, text, magnitude, identity-by-emphasis   | the `ink` ramp (light) / the shared `dark` ramp (dark)                            | `--bit-ink`, `--bit-ink-2`, `--bit-ink-3`, `--bit-ink-4`, `--bit-grey`, `--bit-hair`, `--bit-paper`                          | `theme.mantine.ts → colors.ink`; steps picked in `bit.css`         |
| **Red** — state: crossed, failed, worsening, net-negative | the re-cut `red` ramp, shade 6 light / 5 dark                                     | `--bit-red`                                                                                                                  | `theme.mantine.ts → colors.red`; `bit.css`                         |
| **Stance** — polarity: against ↔ for, media-vs-public gap | Mantine's stock `orange` (against) and `blue` (for), two steps each, ink midpoint | `--bit-stance-against-strong`, `--bit-stance-against`, `--bit-stance-neutral`, `--bit-stance-for`, `--bit-stance-for-strong` | Mantine default ramps (no app override); steps picked in `bit.css` |

### 1.1 Chrome roles (UX Spec A3.1 → bit tokens)

| Spec role                               | Token                                       | Light           | Dark              |
| --------------------------------------- | ------------------------------------------- | --------------- | ----------------- |
| Page plane                              | `ADMIN_SURFACE` (`config/theme/surface.ts`) | `ink-0`         | `dark-8`          |
| Surface (cards, panels)                 | `--bit-paper`                               | `white`         | `dark-7`          |
| Surface raised (drawer, popover, modal) | Mantine `Paper`/`Drawer` default background | Mantine default | Mantine default   |
| Text primary                            | `--bit-ink`                                 | `ink-8`         | `ink-0`           |
| Text secondary                          | `--bit-ink-2`                               | `ink-5`         | `ink-2`           |
| Text muted (meta, axes)                 | `--bit-ink-3`                               | `ink-3`         | `ink-3`           |
| Hairline border                         | `--bit-hair`                                | `ink-1`         | `dark-5`          |
| Baseline / axis, neutral marks          | `--bit-ink-4`, `--bit-grey`                 | `ink-2`         | `ink-6` / `ink-5` |

Both schemes are **selected**, not computed: each dark value is its own step,
chosen against the dark surface.

### 1.2 Magnitude and identity — ink only

- Magnitude (reach, volume, a heatmap cell, a 7-day mean) is **ink density**:
  more = darker step. No sequential hue ramp exists in this app.
- Identity: charts have one series in ink; every other series is `--bit-grey`.
  When two series both matter, draw two charts (small multiples) or a table.
  Platforms and source classes carry **no hue** — an icon or a word only.
- Text never wears a data colour. A mark beside the text carries identity.

### 1.3 Red — state, never stance

`--bit-red` means one thing: _this is bad news or urgent_. A tripwire crossed, a
source blocked, a delta that worsened, a net-negative subject. It always ships
with a word or an icon (`WarningIcon`, `ProhibitIcon`), never alone. It is not
used for stance, for a category, for emphasis, or for a primary button.

### 1.4 The stance pair — validated

Stance is an **ordinal** scale: strongly against · against · neutral · for ·
strongly for. Against is warm (orange), for is cool (blue), the midpoint is the
neutral grey already on the board. Never red/green, never red for against
(party-colour reading in Nepali politics — UX Spec A3.2).

| Token                         | Light (surface `white`) | Dark (surface `dark-7`) |
| ----------------------------- | ----------------------- | ----------------------- |
| `--bit-stance-against-strong` | `orange-9`              | `orange-9`              |
| `--bit-stance-against`        | `orange-7`              | `orange-7`              |
| `--bit-stance-neutral`        | `--bit-grey` (`ink-2`)  | `--bit-grey` (`ink-5`)  |
| `--bit-stance-for`            | `blue-6`                | `blue-7`                |
| `--bit-stance-for-strong`     | `blue-8`                | `blue-9`                |

Validator (`dataviz` skill `validate_palette.js`, run 2026-09-06):

- Light, ordinal per arm: orange-7 → orange-9 pass, light end 3.02:1; blue-6 → blue-8 pass, light end 3.53:1.
- Light, cross-pole (categorical): mild pair ΔE 27.2 protan, strong pair 24.3; all ≥ 3:1 on the surface.
- Dark, ordinal per arm: orange-7 → orange-9 pass, light end 4.39:1; blue-7 → blue-9 pass, light end 3.10:1.
- Dark, cross-pole (categorical): mild pair ΔE 26.1 protan, strong pair 22.1; all ≥ 3:1 on the surface.
- One note: dark `orange-7` sits at OKLCH L 0.685, just above the dark categorical band (≤ 0.67). Accepted because the ordinal step gap (which is what the strip needs) fails at the next darker step, and the cross-pole separation is three times the target.

Rules that make the pair safe regardless of vision: a stance mark always has its
**word** (against / for) and its **position** (left / right of the centred
neutral gap), and a `DenominatorPair` attached. Never a pie, donut, or
three-number row.

### 1.5 Status words

List status (a watch's collection state, a story's tone) is `StatusBadge` with
the tone maps in each module's `*.constants.ts`. Collection health is a `Pill`
with a word and an icon: _healthy_ · _degraded_ · _blocked_ · _unknown_.
_Unknown_ renders as unknown, never as healthy. No green or yellow ramp is added
for Mintwater state; "healthy" is a word.

---

## 2. Typography

### 2.1 The voices (components in `components/bit-type/`)

| Voice     | Face                                | Token                | Use                                                                                              |
| --------- | ----------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| `Figure`  | Doto, 700, tabular                  | `--bit-font-figure`  | every count, every `n`, the hero. Sized by its caller (7rem hero, 1.625rem tile, 1.375rem spine) |
| `Mono`    | Geist Mono, tabular                 | `--bit-font-mono`    | values, labels, chips, anything that lines up                                                    |
| `Eyebrow` | Geist Mono 10px, uppercase, tracked | `--bit-font-mono`    | the small label over or beside a thing; the `n=` in a denominator                                |
| `Heading` | Geist Mono 11px, 500, uppercase     | `--bit-font-mono`    | a region's title (`h2` by default)                                                               |
| `Caption` | Stack Sans, `fz xs`                 | Mantine `fontFamily` | one sentence of context                                                                          |

Weights: Doto is 700 only. Mono is 400/500. Body is 400/500/600 — never 700,
no italics except quoted source text (UX Spec A1.2).

### 2.2 Spec roles → keys (confirmed 2026-09-06: map, do not re-cut)

| Spec role                                        | Rendering                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `meta` (timestamps, denominators, source labels) | `Eyebrow`, or `Mono` at `fz="xs"`                                                         |
| `small` (chips, cells, filter labels)            | `Pill`; table cells `fz="xs"`                                                             |
| `body` (comment text, descriptions)              | `Text fz="sm"` in Stack Sans                                                              |
| `body-lg` (finding band, report prose)           | `Text fz="md"`                                                                            |
| `h4` card / panel title                          | `Heading`                                                                                 |
| `h3` section header                              | `SectionHeading` (`Heading` left, `Eyebrow` right)                                        |
| `h2` screen title                                | the context bar's subject in `Mono fz="md"`; the page's `<VisuallyHidden component="h1">` |
| `h1` Today's hero                                | the count as `Figure`, the sentence in `Mono fz="xl"`                                     |
| `figure` stat-tile value                         | `StatTile` (`Figure`)                                                                     |

`font-variant-numeric: tabular-nums` is already on `Figure` and `Mono`; use it on
any other vertically aligned figure.

### 2.3 Mixed script — Devanagari

A comment routinely mixes Devanagari, romanised Nepali and English.

- **Face:** Noto Sans Devanagari, loaded in `layouts/root-layout/root-layout.tsx`
  with `next/font/google` and exposed as `--font-devanagari`. It is appended to
  the body `fontFamily` and the headings family in `theme.mantine.ts`, and to
  `--bit-font-mono` in `bit.css`, so Devanagari glyphs fall through to it in
  every voice except `Figure` (digits in chrome are Western — UX Spec D7).
- **Line height:** a block whose text is Devanagari uses `--bit-lh-devanagari`
  (= `--mantine-line-height-xl`, 1.65 — the spec's 22/13). Apply per block by
  detected script, not globally.
- **`lang`:** every block of content carries its `lang` (`ne`, `hi`, `en`), so
  screen readers and hyphenation behave.
- **Never** autocorrect, spellcheck or normalise romanised Nepali in the display
  path. The spelling is evidence.
- **Truncation** is on grapheme-cluster boundaries (`Intl.Segmenter`), never by
  character count. Lives in `lib/format.ts` when a surface needs it.

---

## 3. Space, radius, elevation, layers

| Scale     | Value                                                      | Rule                                                                                                                             |
| --------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Spacing   | Mantine `spacing` (`xs` … `xl`), unchanged                 | **Within** a data row: `xs`/`sm`. **Between** sections: `lg`/`xl`. Dense inside, calm between (UX Spec A1.1; `DESIGN.md` Part 3) |
| Radius    | controls and chips `xl` (pill); surfaces the theme default | A tile is never a capsule; a `Pill` is never a rectangle                                                                         |
| Border    | hairline `--bit-hair`, solid                               | **No dashed borders.** "Provisional" has its own vocabulary (`ClaimChip: unverified`, `GapMarker`)                               |
| Shadow    | none, except Mantine's own on `Drawer`, `Popover`, `Modal` | Space before borders before shadows                                                                                              |
| z-index   | Mantine defaults                                           | none added                                                                                                                       |
| Icon size | 16 in chrome and rail; Phosphor `regular`                  | Icon-only controls only in the rail and row actions; elsewhere an icon has a label                                               |

---

## 4. Layout and breakpoints

| Region                           | Rendering                                                                                                           | Token / key                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Rail                             | `AdminShell` navbar, collapsible, `persistKey="mojito-admin"`                                                       | shell default                                                |
| Context bar                      | shared wrapper under `layouts/`, sticky first child of the panel: subject · window · collection health · data-as-of | `--bit-bar-height` (3rem — UX Spec A2, confirmed 2026-09-06) |
| Main                             | fluid; tables and trees full width                                                                                  | —                                                            |
| Reading column (prose, findings) | `Container size="sm"`                                                                                               | Mantine `sm` = 720 (UX Spec A2)                              |
| Evidence drawer                  | Mantine `Drawer position="right"`, `size="md"`                                                                      | Mantine `md` = 440, inside the spec's 400–720                |

Breakpoints stay Mantine's; the spec's shell behaviour maps onto them
(confirmed 2026-09-06):

| Below | Behaviour                                                                                                                                               |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lg`  | the drawer overlays main rather than sitting beside it                                                                                                  |
| `md`  | the rail auto-collapses to icons                                                                                                                        |
| `sm`  | mobile: Today, Alerts, a story summary, a finding summary — read-only. Conversation, Dataset, Report, Setup and Flow say plainly they are not available |

---

## 5. Component rules

- **State ≠ action.** `Pill` is a `<span>` when it says something and a
  `<button>` when it does something. `StatusBadge` is a fact. A `MaybeLink` is a
  lever.
- **`Figure` binds to evidence.** Every rendered count carries an evidence
  reference and opens the evidence drawer; one that cannot resolve renders
  struck through with `WarningIcon` and the reason, never as a bare number.
- **`DenominatorPair` is indivisible.** A share is `Mono` value + `Eyebrow`
  `n=`, one inline element. There is no API to render the percentage alone.
- **`ClaimChip` leads.** fact · evidence · inference · estimate · unverified — a
  neutral `Pill` before the statement, never coloured.
- **Confidence is a word** (low · moderate · high · insufficient) plus three
  cells. No decimal, anywhere, including tooltips and exports.
- **Charts are squares.** Inline SVG `<rect>` cells on the lattice, `DottedBaseline`
  as every axis, `StepChart` steps never curves. No chart library. Every chart has
  `role="img"` + an `aria-label` sentence and a table view reachable by keyboard.
- **Charts default to change.** Velocity first; volume behind a toggle.
- **Quiet is content.** `QuietBlock`, `DegradedBand` and `CollectionStatusLine`
  are drawn at the same weight and on the same surface as a story card — never
  centred grey italics.
- **The alternative explanation is part of the finding.** One component; same
  type size; adjacent in reading order.
- **Skeletons, never spinners**, shaped like the region they replace,
  `role="status" aria-busy`.

---

## 6. Forbidden

- A raw hex, px, or one-off shadow / radius / z-index in a module. Add a token
  here and in `bit.css` first.
- A `--bit-*` token defined anywhere but `config/theme/bit.css`.
- `light-dark()` inside a `.module.css` (the pipeline lowers it into nothing).
- Red for stance, for a category, or for emphasis. Green for "good".
- A percentage without its `n`. A confidence as a number.
- A pie or donut for stance; a dual-axis chart; a rainbow ramp; a number on
  every data point; recolour-on-filter; a ninth hue.
- A dashed border. A centred illustration in an empty state.
- A mention count as a headline. The word **bot** in any user-facing string.
- A per-account authenticity badge — the component does not exist.
- A "clean view" that hides `GapMarker`s.
- A type voice as a global class. `Figure`, `Mono`, `Eyebrow`, `Heading`,
  `Caption` are components.
