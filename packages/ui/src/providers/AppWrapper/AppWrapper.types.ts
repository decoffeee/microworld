import type { MantineColorScheme, MantineThemeOverride } from "@mantine/core";
import type { QueryClientConfig } from "@tanstack/react-query";
import type { ReactNode } from "react";

export interface AppWrapperProps {
  children: ReactNode;
  /**
   * App-specific theme overrides, **merged on top of `peppermintTheme`** — the
   * shared design system, which applies whether or not this is passed.
   *
   * Omit it unless the app genuinely deviates. Restating the design system per
   * app is how the apps drift apart.
   */
  theme?: MantineThemeOverride;
  /**
   * Colour scheme used before the user picks one. Pair with `<ColorSchemeScript />`
   * in the layout's `<head>` — without it, `"dark"` flashes light on first paint.
   */
  defaultColorScheme?: MantineColorScheme;
  /**
   * Wrap the tree in a `QueryClientProvider`. Defaults to `true`: every app in
   * this repo routes server state through React Query.
   *
   * Setting `false` does not remove the dependency — `@tanstack/react-query`
   * must be installed either way, since the provider is statically imported.
   */
  withQuery?: boolean;
  /** Forwarded to `QueryClientWrapper`. Ignored when `withQuery` is `false`. */
  queryConfig?: QueryClientConfig;
}
