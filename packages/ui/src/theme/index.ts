"use client";

import { createTheme } from "@mantine/core";

import { peppermintThemeMain } from "./theme.main.js";
import { peppermintThemeComponents } from "./theme.components.js";

export { peppermintThemeMain } from "./theme.main.js";
export { peppermintThemeComponents } from "./theme.components.js";

/**
 * The Peppermint theme — the design system every app in this repo renders with.
 *
 * `AppWrapper` applies it automatically; an app's own `theme` prop is merged on
 * top of it, never in place of it. An app should not need to import this
 * directly, and should not restate its values.
 */
export const peppermintTheme = createTheme({
  ...peppermintThemeMain,
  components: peppermintThemeComponents,
});
