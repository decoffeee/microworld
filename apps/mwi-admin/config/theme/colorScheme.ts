import type { MantineColorScheme } from "@peppermint/ui";

/**
 * Colour scheme applied before the user picks one.
 *
 * Deliberately in its own file, importing **only a type** from `@peppermint/ui`.
 * That import is erased at compile time, so this module has no runtime
 * dependency on the package and can be read from a Server Component —
 * `root-layout.tsx` needs it for `<ColorSchemeScript />` in `<head>`.
 *
 * Anything that evaluates a Mantine value at module scope (`Modal.extend()`,
 * `createTheme()`) cannot be read from a Server Component: `@peppermint/ui` is a
 * `"use client"` module, so on the server its value exports are client-reference
 * proxies. That is why the shared theme is applied inside `AppWrapper`, below
 * the client boundary, rather than passed down from here.
 */
export const DEFAULT_COLOR_SCHEME: MantineColorScheme = "light";
