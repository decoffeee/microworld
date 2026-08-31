# @peppermint/ui

The single door to Mantine. Every Mantine component, hook, and helper an app or
another package uses comes through here — `@mantine/*` never appears in an import
anywhere else, and the shared ESLint config enforces it.

**Status:** base. The wrapper and its subpath exports work, and the provider tree
([`AppWrapper`](../../usage-doc/ui/AppWrapper.md),
[`QueryClientWrapper`](../../usage-doc/ui/QueryClientWrapper.md)) is built. No
first-party _presentational_ components have been added yet.

## What the main barrel re-exports

```ts
import {
  Button,
  Stack,
  useDisclosure,
  notifications,
  modals,
} from "@peppermint/ui";
```

| Source                   | Why it is in the main barrel                          |
| ------------------------ | ----------------------------------------------------- |
| `@mantine/core`          | components, theming, `MantineProvider`                |
| `@mantine/hooks`         | `useDisclosure`, `useDebouncedValue`, `useMediaQuery` |
| `@mantine/dates`         | date and time inputs — in nearly every admin form     |
| `@mantine/form`          | the form engine `FormWrapper` builds on               |
| `@mantine/notifications` | the mandated channel for API errors and messages      |
| `@mantine/modals`        | imperative `modals.open` / `openConfirmModal`         |
| `@mantine/spotlight`     | command palette                                       |
| `@mantine/nprogress`     | route progress bar, mounted by `AppWrapper`           |

675 exports. It is `export *` on purpose — see
[decision 5](../architecture/decisions.md#5-peppermintui-re-exports-mantine-wholesale-export-).

## Providers

The tree an app mounts at its root, in `src/providers/`:

| Export                                                           | Role                                                                    |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [`AppWrapper`](../../usage-doc/ui/AppWrapper.md)                 | Mantine + modals + notifications + progress, and React Query by default |
| [`QueryClientWrapper`](../../usage-doc/ui/QueryClientWrapper.md) | `QueryClient` with the repo's framework defaults                        |

```tsx
<AppWrapper>{children}</AppWrapper>
```

`AppWrapper` imports `@peppermint/ui/styles.css` itself, so an app that mounts it
is styled without importing anything. The one thing it cannot do is render
`<ColorSchemeScript />` — that belongs in the layout's `<head>`.

## The theme

[`peppermintTheme`](../../usage-doc/ui/theme.md) in `src/theme/` is the design
system for every app in the repo — brand palette, type scale, contrast rules,
and component defaults (including `Modal` body padding `0`).

Apps do not restate it and rarely import it: `AppWrapper` applies it, and an
app's own `theme` prop is **merged on top** rather than replacing it, so
overriding one value never costs an app the rest of the system.

```tsx
<AppWrapper theme={{ defaultRadius: "xl" }}>  // radius changes, nothing else does
```

An override that two apps both need is not an override — it belongs in
`peppermintTheme`.

## Opt-in subpaths

Six heavy domains are deliberately **not** in the main barrel. Each drags a
large transitive dependency, so they get their own entry point and only the
route that imports one pays for it.

| Import                          | Wraps                     | Weight           |
| ------------------------------- | ------------------------- | ---------------- |
| `@peppermint/ui/charts`         | `@mantine/charts`         | Recharts         |
| `@peppermint/ui/editor`         | `@mantine/tiptap`         | TipTap           |
| `@peppermint/ui/carousel`       | `@mantine/carousel`       | Embla            |
| `@peppermint/ui/code-highlight` | `@mantine/code-highlight` | highlight.js     |
| `@peppermint/ui/dropzone`       | `@mantine/dropzone`       | react-dropzone   |
| `@peppermint/ui/icons`          | `@phosphor-icons/react`   | ~9k icon exports |

```ts
import { AreaChart } from "@peppermint/ui/charts";
import "@peppermint/ui/styles/charts.css";
```

`icons` is the only subpath with no stylesheet to pair with — Phosphor renders
inline SVG. It is the sanctioned path for every icon in the repo; nothing
imports `@phosphor-icons/react` directly.

```tsx
import { House } from "@peppermint/ui/icons";
```

## Stylesheets

Mantine CSS is re-exported too, so app code never names `@mantine/*` in a CSS
import either.

**Base styles — usually nothing to do.** `AppWrapper` imports the aggregate
stylesheet itself, so mounting it loads core, dates, notifications, nprogress,
and spotlight styles. Import it by hand only when mounting Mantine without
`AppWrapper`:

```ts
import "@peppermint/ui/styles.css";
```

**Per route, alongside a subpath import:**

```ts
import "@peppermint/ui/styles/charts.css";
import "@peppermint/ui/styles/editor.css";
import "@peppermint/ui/styles/carousel.css";
import "@peppermint/ui/styles/code-highlight.css";
import "@peppermint/ui/styles/dropzone.css";
```

These are served from `src/styles/` rather than `dist/` — `tsc` does not process
CSS, so the source files are the shipped files.

## Layout

```
packages/ui/
├── docs/                    implementation docs, one per first-party component
└── src/
    ├── index.ts             main barrel
    ├── css.d.ts             ambient `*.css` declaration, for AppWrapper's import
    ├── providers/           AppWrapper, QueryClientWrapper
    │   └── index.ts
    ├── components/          first-party presentational components — empty today
    │   └── index.ts
    ├── charts|editor|carousel|code-highlight|dropzone|icons/
    │   └── index.ts         one subpath entry point each
    ├── styles.css           base stylesheet
    └── styles/              per-domain stylesheets
```

`providers/` holds context providers; `components/` holds rendered UI. A provider
supplies context to a subtree without drawing anything, so keeping them apart
stops the barrel from mixing the two.

## Adding a first-party component

A component belongs here when it is genuinely shared UI with no admin-domain
knowledge — admin-specific composition goes in `@peppermint/admin` instead.

Follow [adding a component](../guides/adding-a-component.md). The barrel chain is
`components/<Name>/index.ts` → `components/index.ts` → `src/index.ts`, and both
`packages/ui/docs/<Name>.md` and `usage-doc/ui/<Name>.md` ship with it.

## Constraints

- **Imports nothing internal.** Not `utils`, not `api-client`. It is the base of
  the dependency graph and must stay there.
- **`"use client"` on every file.** Mantine uses hooks.
- **It is the one package allowed to import `@mantine/*`.** Its
  `eslint.config.mjs` disables `no-restricted-imports` for `src/**` — do not copy
  that override into any other package.
- Mantine 9 prop names differ from v7. Check the v9 docs rather than recalling v7.
