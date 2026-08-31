/**
 * Theme barrel.
 *
 * The design system itself lives in `@peppermint/ui` (`peppermintTheme`) and is
 * applied by `AppWrapper` — the app does not restate it. Only genuinely
 * app-specific theme values belong here: the default colour scheme, and the
 * admin ground, which is a Mojito decision rather than a system one.
 */
export { DEFAULT_COLOR_SCHEME } from "./colorScheme";
export { ADMIN_SURFACE } from "./surface";
