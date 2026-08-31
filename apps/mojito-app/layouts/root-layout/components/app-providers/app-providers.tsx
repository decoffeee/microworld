"use client";

import { AppWrapper } from "@peppermint/ui";

import { DEFAULT_COLOR_SCHEME } from "@/config/theme";

import type { AppProvidersProps } from "./app-providers.types";

// Boot-time configuration for the API client and the mutation notification
// defaults. Imported for its side effect: the module runs its configure calls
// once, on first import, and this is the highest point in the client tree.
import "@/lib/api";

/**
 * The `"use client"` boundary for the whole app.
 *
 * No `theme` prop: `AppWrapper` applies the shared `peppermintTheme` from
 * `@peppermint/ui`, which is the design system for every app in the repo. Pass
 * `theme` only for values genuinely specific to Mojito — it is merged on top of
 * the shared theme, never in place of it.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <AppWrapper defaultColorScheme={DEFAULT_COLOR_SCHEME}>
      {children}
    </AppWrapper>
  );
}
