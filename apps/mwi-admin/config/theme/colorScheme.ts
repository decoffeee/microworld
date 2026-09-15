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

/**
 * Where Mantine keeps the operator's colour-scheme choice.
 *
 * **This mirrors Mantine's own default and must stay equal to it.**
 * `AppWrapper` does not forward a `localStorageKey` to `MantineProvider`, so
 * the provider uses Mantine's default — and `ColorSchemeInit`, which reads the
 * value before paint, has to look under the same name.
 *
 * If Mantine ever changes that default, the two disagree and the symptom is
 * specific: the toggle keeps working, but a dark-mode operator sees a flash of
 * light on every load, because the pre-paint script looks in the old place and
 * finds nothing. Named here so that failure has somewhere to be found.
 */
export const COLOR_SCHEME_STORAGE_KEY = "mantine-color-scheme-value";
