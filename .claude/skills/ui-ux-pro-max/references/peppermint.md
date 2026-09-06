# Peppermint translation layer

The translation tables for `ui-ux-pro-max` only. Doctrine lives in `.claude/DESIGN.md`; tokens live
in `apps/<app>/docs/design/` and are written by `/sync-design <app>` alone. The same rules are
searchable: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<query>" --stack peppermint`.

## §1 Concept → framework rendering

| Concept                    | Peppermint rendering                                                                                                          | Doc                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Card / surface             | `Paper withBorder`; never a card-as-button (state ≠ action)                                                                   | `usage-doc/ui/theme.md`                    |
| Data table / list page     | `DataTableShell` + `import "@peppermint/ui/styles/datatable.css"`; every column carries a Phosphor `icon`                     | `usage-doc/admin/DataTableShell.md`        |
| Quick create / edit        | `ModalTableShell` with `createFormComponent` / `editFormComponent`; the form is `FormWrapper` alone                           | `usage-doc/admin/ModalTableShell.md`       |
| Page form                  | `FormWrapper` > bounded flex column > `FormShell`; `FormSection` for titled groups                                            | `usage-doc/admin/FormShell.md`             |
| Stepper / wizard           | `FormShell steps` + `FormWrapper stepFields` (equal length); `allowStepJump`                                                  | `usage-doc/admin/FormShell.md`             |
| Status chip                | `StatusBadge` / `statusColumn` with a `StatusToneMap` — word + color + position                                               | `usage-doc/admin/columns.md`               |
| Date / flag cell           | `dateColumn` / `booleanColumn`                                                                                                | `usage-doc/admin/columns.md`               |
| Confirm dialog             | `openReasonConfirmModal` (`consequence`, `confirmLabel` names the act) · `openTypedConfirmModal` (`phrase`)                   | `usage-doc/admin/actions.md`               |
| Toast / feedback           | `useAppMutation` notifications (auto on failure); `notifications.show` from `@peppermint/ui`                                  | `usage-doc/admin/primitives.md`            |
| Skeleton                   | `Skeleton` shaped like the rows or tiles, `role="status" aria-busy`                                                           | `.claude/STANDARDS.md`                     |
| Empty / no-results / error | The shell's `DataTableShellEmptyState` (three variants); a page-level `*States` component elsewhere                           | `usage-doc/admin/DataTableShell.md`        |
| Tabs                       | `DataTableShell tabs=[{ label, icon, filter \| forceFilter }]`                                                                | `usage-doc/admin/DataTableShell.md`        |
| Filters / search           | URL search params; `headerRight` for the primary action; `searchScopeLabel` names the scope                                   | `.claude/rules.md`                         |
| Row / bulk actions         | `rowActionsColumn` / `RowActionsMenu`: destructive last below a divider; hidden beats disabled + `disabledReason`             | `usage-doc/admin/actions.md`               |
| Nav / breadcrumbs          | `AdminShell` navigation + `breadcrumbs`; `ModuleHeader`, `AccessMenu`, `BookmarkButton` from `@peppermint/ui`                 | `usage-doc/admin/AdminShell.md`            |
| Hero / CTA                 | N/A — `DESIGN.md` Part 5 patterns; one page-level anchor (§1.1)                                                               | `.claude/DESIGN.md`                        |
| Icon                       | Curated barrel `packages/ui/src/icons/index.ts`, `regular` default, `duotone` empty/error, `bold` small chrome                | `packages/ui/src/icons/index.ts`           |
| Chart                      | `@peppermint/ui/charts` (`AreaChart`, `BarChart`, `LineChart`, `DonutChart`, `Heatmap`) + `styles/charts.css`                 | `packages/ui/package.json`                 |
| Sparkline / KPI            | `Sparkline`, `BarsList`; in mojito-app a `bit-*` figure                                                                       | `apps/gunaso/modules/core/dashboard`       |
| Animation                  | CSS module, opacity-first, `@media (prefers-reduced-motion: reduce)`; no GSAP or framer-motion                                | `.claude/STANDARDS.md`                     |
| Tokens                     | `apps/<app>/config/theme/theme.mantine.ts` keys, proposed through `/sync-design`                                              | `.claude/skills/mint-design-sync/SKILL.md` |
| Dark mode                  | Color scheme + `var(--mantine-color-*)`; `[data-mantine-color-scheme="dark"]` for custom properties                           | `apps/mojito-app/config/theme/bit.css`     |
| Typography                 | `next/font` in `layouts/root-layout` + `theme.fontFamily` / `headings.fontFamily`; `fz="xl"` not `rem()` in Server Components | `usage-doc/ui/theme.md`                    |
| Spacing / radius / shadow  | `theme.spacing`, `theme.radius` / per-component `radius`, `theme.shadows` — keys, never numbers                               | `usage-doc/ui/theme.md`                    |
| Page gutter / background   | The page's outer `Box` (`AdminShell.Main` has no padding); `AdminShell surface` for the ground                                | `usage-doc/admin/AdminShell.md`            |
| Heading                    | `<VisuallyHidden component="h1">` on every page — neither shell emits one                                                     | `apps/mojito-app/docs/AI.md`               |
| Error boundary             | `ModuleErrorBoundary` with `resetKeys` around every module                                                                    | `usage-doc/admin/ModuleErrorBoundary.md`   |
| Route file                 | `app/` page re-exports the module; no logic, no `"use client"`                                                                | `.claude/CLAUDE.md`                        |
| Sign-in                    | `AuthShell` (`aside` switches to two columns from `md`)                                                                       | `usage-doc/admin/AuthShell.md`             |
| Modal padding              | Body padding is `0` by theme — pad the content wrapper (`Box`/`Stack`/`Modal.Section`); confirm modals via `styles.inner`     | `.claude/CLAUDE.md`                        |

## §2 Engine output → Peppermint

| Engine emits                          | Becomes                                                                                       | Notes                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `--color-primary`                     | `theme.primaryColor` → a 10-shade `colors.<name>` ramp + `primaryShade`                       | mojito-app: `ink`, `primaryShade { light: 8, dark: 1 }`  |
| `--color-on-primary` / `on-*`         | Mantine `autoContrast` + variant; not a token                                                 | `PRIMARY_CONTRAST` var pattern in `theme.mantine.ts`     |
| `--color-secondary` / `accent`        | A second ramp only if a real second semantic exists; otherwise dropped                        | One accent max — mojito-app's is `red`, meaning bad news |
| `--color-destructive`                 | `colors.red` (app may re-cut the ramp)                                                        | `color="red"` on Buttons; red tones in `StatusToneMap`   |
| success / warning                     | `green` / `yellow` ramps + a word in `StatusBadge`                                            | Never color alone                                        |
| `--color-background` / `card`         | `AdminShell surface` + `Paper`                                                                | `ADMIN_SURFACE` in `config/theme/surface.ts`             |
| Google Fonts URL / `@import`          | `next/font/google` loaders + `theme.fontFamily`, `headings.fontFamily`, `fontFamilyMonospace` | Variables set on `<html>` so portals resolve them        |
| `--space-*` table                     | `theme.spacing` keys; density dial ⇒ prefer `sm`/`xs` defaults                                | Never new numbers                                        |
| `--radius-*`                          | `theme.defaultRadius` / per-component `radius` (`Button.extend({ defaultProps })`)            | mojito-app: pill controls, rectangular surfaces          |
| `--shadow-*`                          | `theme.shadows`                                                                               | Space before borders before shadows (`DESIGN.md` §1.2)   |
| Glass / blur / gradient effects       | One CSS module on the one signature surface, using `var(--mantine-color-*)`                   | Never on a table or form                                 |
| `.btn-primary { … }` component CSS    | `Button.extend({ defaultProps, styles, vars })` in the app theme components file              | Same for `.card`, `.input`, `.modal`                     |
| Hover transitions 150–300 ms          | CSS module + reduced-motion block, only where motion is feedback                              | `STANDARDS.md` Motion standards                          |
| GSAP snippet                          | Dropped; the intensity tier is kept as guidance                                               | Motion tier ≤ 3                                          |
| Icon names                            | `<Name>Icon` from `@peppermint/ui/icons`; add the barrel export first if missing              | Weight by role                                           |
| Chart.js / Recharts / D3 / ApexCharts | `@peppermint/ui/charts` equivalent; in mojito-app a `bit-*` figure                            | Legend words + theme ramp for series                     |
| Pre-delivery checklist                | `/design-check` (Part 8 + output contract) and `/verify`                                      | The engine's list recommends Heroicons/Lucide — ignore   |

## §3 Doctrine inversions

`DESIGN.md:17`: consumer and marketing UI "inverts several of these priorities". These are the ones
the engine defaults to.

| Engine default                        | Admin rule                                                                                            | Cite                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Mobile-first breakpoints              | Desktop-first for trained operators; table/analytics-heavy screens may be desktop-first, never broken | `DESIGN.md:17`; `STANDARDS.md` Responsive standards |
| 44 × 44 touch targets everywhere      | Fitts: frequent targets big and near, dangerous targets small and far; `size="sm"` in tables is right | `DESIGN.md` §1.5                                    |
| Landing pattern + CTA placement       | Page patterns A–F; one page-level anchor                                                              | `DESIGN.md` Part 5, §1.1                            |
| Palette generation                    | Zero invention — every token traces to guidelines or a confirmed Mantine default via `/sync-design`   | `STANDARDS.md` Design system enforcement            |
| Heroicons / Lucide                    | Phosphor via `@peppermint/ui/icons` only                                                              | `CLAUDE.md` Phosphor Icons                          |
| GSAP scroll / stagger / parallax      | Nothing installed; CSS module, opacity-first, reduced-motion                                          | `STANDARDS.md` Motion standards                     |
| Chart.js / Recharts / D3              | `@peppermint/ui/charts`                                                                               | `CLAUDE.md` Monorepo Structure                      |
| Hover transitions by default          | Motion only for overlays, reveals, state and selection feedback                                       | `STANDARDS.md` Motion standards                     |
| `cursor: pointer` on cards            | Only real actions get affordance; state ≠ action                                                      | `DESIGN.md` §1.9                                    |
| "Hero" anchors                        | The page's one question and its anchor                                                                | `DESIGN.md` Part 2                                  |
| Glass / gradients on utility surfaces | Aesthetics is last on the ladder; one bold moment, tables quiet                                       | `DESIGN.md` Part 3; `design-decisions` §2.5         |
| Dark palette by default               | Both schemes from the same ramps                                                                      | `DESIGN.md` Layer 6                                 |
| Color-coded status                    | Words + color + position                                                                              | `DESIGN.md` Layer 4                                 |
| Emoji as icons                        | Never                                                                                                 | `CLAUDE.md` Phosphor Icons                          |

## §4 Per-app visual vocabulary

`gunaso` has no `apps/<app>/docs/design/` yet; **mojito-app's exists** (`apps/mojito-app/docs/design/`,
written by `/sync-design` on 2026-09-06 — read it before proposing). Every `NEW TOKEN` still goes through
`/sync-design <app>` before anyone codes it.

- **mojito-app** — a monochrome _bit language_: dot-matrix figures, mono labels, one red, charts made
  of squares. Read `apps/mojito-app/docs/AI.md` → "The bit language" before proposing anything.
  Tokens: `apps/mojito-app/config/theme/theme.mantine.ts` (`colors.ink`, re-cut `colors.red`, pill
  `radius: "xl"` on controls, `primaryShade { light: 8, dark: 1 }`), `config/theme/bit.css`
  (`--bit-*`), `config/theme/surface.ts`. Figures are hand-drawn SVG in `components/bit-*`, not
  chart components. Type voices are components (`Figure`, `Mono`, `Eyebrow`, `Heading`, `Caption`). Colour has three jobs
  only — ink, red for state, the validated blue↔orange `--bit-stance-*` pair for polarity — and a
  Devanagari companion face (`--font-devanagari`) trails every text stack.
- **gunaso** — the shared Peppermint look: `usage-doc/ui/theme.md`; the dashboard module is the
  reference for `@peppermint/ui/charts` usage.

**Never recommend:** `ModalPaper`, `RequireStaff`, `createListModule` — named in older docs, absent
from the code (`.claude/FAILURE-LOG.md`). The real surface wrapper is `DataTableShell mainComponent`.
