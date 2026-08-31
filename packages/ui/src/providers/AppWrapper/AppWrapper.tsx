"use client";

import { MantineProvider, mergeThemeOverrides } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { NavigationProgress } from "@mantine/nprogress";

import { peppermintTheme } from "../../theme/index.js";
import { QueryClientWrapper } from "../QueryClientWrapper/index.js";
import type { AppWrapperProps } from "./AppWrapper.types.js";

// Self-referencing import, resolved through this package's own `exports` map.
// Mounting AppWrapper therefore loads the base Mantine styles — an app cannot
// forget them. The stylesheet list itself lives in src/styles.css.
import "@peppermint/ui/styles.css";

/**
 * The provider tree every Peppermint app boots with.
 *
 * Renders in the app's root layout, below `<ColorSchemeScript />` — that script
 * belongs in `<head>` and cannot be mounted from here.
 */
export function AppWrapper({
  theme,
  defaultColorScheme = "light",
  withQuery = true,
  queryConfig,
  children,
}: AppWrapperProps) {
  // The Peppermint theme is the floor, not the default-if-absent: an app's
  // override is layered on top, so overriding one value never costs it the
  // palette, the type scale, or a single component default.
  const mergedTheme = theme
    ? mergeThemeOverrides(peppermintTheme, theme)
    : peppermintTheme;

  const content = (
    <MantineProvider
      theme={mergedTheme}
      defaultColorScheme={defaultColorScheme}
    >
      <ModalsProvider>
        <NavigationProgress />
        <Notifications />
        {children}
      </ModalsProvider>
    </MantineProvider>
  );

  return withQuery ? (
    <QueryClientWrapper config={queryConfig}>{content}</QueryClientWrapper>
  ) : (
    content
  );
}
