# AppWrapper

```tsx
import { AppWrapper } from "@peppermint/ui";
```

The provider tree every Peppermint app boots with: the shared design system,
modals, notifications, route progress, and — by default — React Query.

## Usage

```tsx
// apps/<app>/layouts/root-layout/root-layout.tsx
import {
  AppWrapper,
  ColorSchemeScript,
  mantineHtmlProps,
} from "@peppermint/ui";

export function LayoutRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" {...mantineHtmlProps}>
      <head>
        <ColorSchemeScript defaultColorScheme="light" />
      </head>
      <body>
        <AppWrapper>{children}</AppWrapper>
      </body>
    </html>
  );
}
```

No `theme` prop and no stylesheet import — `AppWrapper` applies
[`peppermintTheme`](theme.md) and loads the base Mantine styles itself.

## The theme is applied for you

`peppermintTheme` is the design system for every app in the repo, and
`AppWrapper` always applies it. Passing `theme` **adds to** it rather than
replacing it:

```tsx
// brand palette, type scale, and every component default stay in place;
// only the radius changes
<AppWrapper theme={{ defaultRadius: "xl" }}>
```

The merge is `mergeThemeOverrides(peppermintTheme, theme)` — your values win on
conflict, everything you don't mention is inherited. So an app never restates
the design system, and can never lose it by accident.

Pass `theme` only for values genuinely specific to one app. If two apps need the
same override, it belongs in `peppermintTheme`, not in both.

## `<ColorSchemeScript />` is required, and cannot go inside AppWrapper

It must render in `<head>`, above where `AppWrapper` mounts. Without it the page
paints in the light scheme and then swaps once React hydrates — a visible flash
for every dark-mode user.

Pass the same value to both:

```tsx
<ColorSchemeScript defaultColorScheme="dark" />
...
<AppWrapper defaultColorScheme="dark">
```

Mismatched values reintroduce the flash they exist to prevent.

## Props

| Prop                 | Type                   | Default           | Notes                                                                  |
| -------------------- | ---------------------- | ----------------- | ---------------------------------------------------------------------- |
| `children`           | `ReactNode`            | —                 |                                                                        |
| `theme`              | `MantineThemeOverride` | `peppermintTheme` | app-specific overrides, **merged on top of** `peppermintTheme`         |
| `defaultColorScheme` | `MantineColorScheme`   | `"light"`         | must match `<ColorSchemeScript />`                                     |
| `withQuery`          | `boolean`              | `true`            | wrap in `QueryClientProvider`                                          |
| `queryConfig`        | `QueryClientConfig`    | —                 | forwarded to `QueryClientWrapper`; ignored when `withQuery` is `false` |

## What it renders

```
QueryClientWrapper          ← only when withQuery (default)
└─ MantineProvider          ← peppermintTheme + your overrides + colour scheme
   └─ ModalsProvider        ← modals.open / openConfirmModal
      ├─ NavigationProgress ← route progress bar
      ├─ Notifications      ← notifications.show
      └─ children
```

`NavigationProgress` renders nothing until driven. Start and complete it around
navigation:

```tsx
import { nprogress } from "@peppermint/ui";

nprogress.start();
nprogress.complete();
```

## withQuery

Defaults to `true` — every app in this repo routes server state through React
Query, and an app that forgets the provider fails at runtime the first time a
`useQuery` renders, not at build time.

Set `false` only for a surface with no server state at all (a static marketing
page, a Storybook decorator):

```tsx
<AppWrapper withQuery={false}>{children}</AppWrapper>
```

**`withQuery={false}` does not remove the dependency.** `QueryClientWrapper` is
statically imported, so `@tanstack/react-query` must be installed either way. It
is already a required peer dependency of `@peppermint/ui`, so this only matters
if you were expecting to omit it.

To tune the query client, pass `queryConfig` rather than reaching for
`QueryClientWrapper` directly:

```tsx
<AppWrapper queryConfig={{ defaultOptions: { queries: { staleTime: 60_000 } } }}>
```

Defaults and merge behaviour: [QueryClientWrapper](QueryClientWrapper.md).

## Where it goes

In the root layout, wrapping everything. One instance per app — nesting a second
`AppWrapper` creates a second `QueryClient`, and the two caches will not see each
other's invalidations.

`layouts/root-layout/` is a `"use client"` module; `app/layout.tsx` re-exports it
and stays a Server Component, per CLAUDE.md → "Routing".

## Testing note

Because `AppWrapper` imports a stylesheet, any test runner that loads
`@peppermint/ui` needs to handle `.css`. Vitest does this out of the box; Jest
needs a `moduleNameMapper` entry mapping `\\.css$` to a stub.
