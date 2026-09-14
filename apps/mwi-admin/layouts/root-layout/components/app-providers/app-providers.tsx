"use client";

import { AppWrapper } from "@peppermint/ui";

import { DEFAULT_COLOR_SCHEME } from "@/config/theme";
// By its own path, not the barrel: the barrel is read by Server Components and
// this file evaluates Mantine values — see `config/theme/index.ts`.
import { MICROWORLD_THEME } from "@/config/theme/theme.mantine";

import type { AppProvidersProps } from "./app-providers.types";

// Boot-time configuration for the API client and the mutation notification
// defaults. Imported for its side effect: the module runs its configure calls
// once, on first import, and this is the highest point in the client tree.
import "@/lib/api";

/**
 * The `"use client"` boundary for the whole app.
 *
 * `theme` is Microworld's override — the monochrome ramp, the one red, pill
 * controls. `AppWrapper` merges it on top of the shared `peppermintTheme` from
 * `@peppermint/ui`, never in place of it, so the type scale and every component
 * default the design system sets still apply underneath.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <AppWrapper
      defaultColorScheme={DEFAULT_COLOR_SCHEME}
      theme={MICROWORLD_THEME}
    >
      {children}
    </AppWrapper>
  );
}
