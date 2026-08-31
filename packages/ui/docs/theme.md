# peppermintTheme — Implementation

Consumer docs: [`usage-doc/ui/theme.md`](../../../usage-doc/ui/theme.md).

```
src/theme/
├── theme.main.ts        palette, typography, contrast — no component imports
├── theme.components.ts  per-component defaults (calls Component.extend())
└── index.ts             createTheme() over both
```

## Why the split

`theme.main.ts` is a plain object literal. `theme.components.ts` calls
`Component.extend()` at module scope, which requires the real Mantine component
objects. Keeping them apart means the palette can be read — by a token audit, a
doc generator, a design-sync check — without evaluating any Mantine component.

`theme.components.ts` carries `"use client"` for the same reason: it touches
component objects, and a Server Component that reached it would get
client-reference proxies with no `.extend`.

## Merged, not defaulted

`AppWrapper` composes `mergeThemeOverrides(peppermintTheme, theme)` rather than
`theme ?? peppermintTheme`. The difference matters: with a `??` default, an app
setting `primaryColor` would silently lose the entire palette, the type scale,
and every component default — a one-line change with an invisible blast radius.
Merging makes the design system the floor rather than a suggestion, and leaves
the override doing only what it says.

The cost is that an app cannot opt out entirely. That is intentional. If one
ever genuinely needs to, it mounts `MantineProvider` itself rather than
`AppWrapper`.

## Shared style objects

`inputStyles` (input, label, error at `xs`) is defined once and spread into
every control rather than repeated per component. `selectDefaults` adds `option`
on top for the two dropdown inputs. The source file this was ported from
repeated the same two-line `styles` block nine times, and had already drifted —
some controls sized their error text, others did not.

## Ported fixes

Three defects came in with the theme and were corrected rather than preserved.
Any of them reappearing is a regression:

- **`h1: { fontSize: "36" }`** — Mantine writes this value directly into
  `--mantine-h1-font-size`, and a unitless number is invalid CSS there, so the
  declaration was dropped and `h1` fell back to the browser default. Now
  `rem(36)`.
- **`fontSize: "… !important"` on the Modal header** — Mantine `styles` become
  inline styles, and React assigns those through `node.style[prop]`, which
  rejects any value carrying `!important`. The whole declaration was discarded,
  so the header was never actually `sm`. The `!important` is gone and the size
  now applies.
- **A `Pills:` key extending `PillsInput`** — `Pills` is not a Mantine component
  (the real names are `Pill`, `PillGroup`, `PillsInput`), so the entry was inert.
  Dropped; `PillsInput` was already configured separately.

An unused `Input` import was also dropped. Adding an `Input.extend()` entry
would have changed the size of every input-derived component in one step, which
is a design decision rather than a port.

## The palette is 11 long

`MantineColorsTuple` is ten shades plus an optional eleventh. Mantine uses index
10 as the `filled` variant background when `autoContrast` determines that
`primaryShade` is too light to carry white text. It is not an off-by-one — do
not "fix" it to ten.

## Known limits

- Stack Sans is declared but never loaded. It is not on Google Fonts, and no
  `@font-face` or `next/font/local` declaration exists anywhere in the repo, so
  every app currently renders the fallback. The theme is the wrong place to fix
  that — the font files and their `next/font/local` call belong to the app's
  root layout.
- `defaults.containerSize` is a raw `1440`, not a token. It is the one hardcoded
  dimension in the theme.
- The theme has no dark-scheme-specific values beyond `primaryShade.dark`.
  Everything else resolves through Mantine's own light/dark variables.
