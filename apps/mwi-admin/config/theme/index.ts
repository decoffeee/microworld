/**
 * Theme barrel.
 *
 * The design system itself lives in `@peppermint/ui` (`peppermintTheme`) and is
 * applied by `AppWrapper` — the app does not restate it. Only genuinely
 * app-specific theme values belong here: the default colour scheme, the admin
 * ground, and the override that makes the product monochrome.
 *
 * `MICROWORLD_THEME` is **not** exported from here on purpose. Everything in this
 * barrel is safe to read from a Server Component, and the theme file is not —
 * it evaluates Mantine values at module scope. Keeping it out means the barrel
 * stays importable anywhere; `AppProviders` imports the theme by its own path.
 */
export { DEFAULT_COLOR_SCHEME } from "./colorScheme";
export { ADMIN_SURFACE, DOT_GRID_SURFACE } from "./surface";
