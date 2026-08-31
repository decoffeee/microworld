import type { Metadata } from "next";
import { ColorSchemeScript } from "@peppermint/ui";

import { DEFAULT_COLOR_SCHEME } from "@/config/theme/colorScheme";

import { AppProviders } from "./components/app-providers";
import type { LayoutRootProps } from "./root-layout.types";

export const metadata: Metadata = {
  title: "gunaso",
  description: "Peppermint application",
};

/**
 * The app's root layout — the `<html>` document itself.
 *
 * Stays a Server Component. `AppProviders` carries the `"use client"` boundary,
 * so only the provider tree is client-rendered and page content below it can
 * still be server-rendered.
 *
 * `<ColorSchemeScript />` must render here, in `<head>`. It runs before React
 * hydrates and applies the stored colour scheme; without it the page paints
 * light and then swaps, which every dark-mode user sees as a flash.
 *
 * The two `<html>` attributes are Mantine's `mantineHtmlProps`, written out
 * literally. That export is plain data rather than a component, so importing it
 * from a `"use client"` package into this Server Component would yield a
 * client-reference proxy instead of the object.
 */
export function LayoutRoot({ children }: LayoutRootProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-mantine-color-scheme={DEFAULT_COLOR_SCHEME}
    >
      <head>
        <ColorSchemeScript defaultColorScheme={DEFAULT_COLOR_SCHEME} />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

export default LayoutRoot;
