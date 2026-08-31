import { rem } from "@mantine/core";
import type { MantineThemeOverride } from "@mantine/core";

/**
 * Palette, typography, and contrast rules — everything in the theme that is not
 * a per-component default. Component defaults live in `theme.components.ts`.
 *
 * This is the design system for every app in the repo. An app does not restate
 * it; `AppWrapper` applies it, and an app override merges on top.
 */
export const peppermintThemeMain: MantineThemeOverride = {
  colors: {
    // 10 shades plus an optional 11th, which Mantine uses for the `filled`
    // variant when `autoContrast` decides the 6th shade is too light.
    brand: [
      "#f1f7fd",
      "#deebfb",
      "#c5ddf8",
      "#9dc9f3",
      "#6fabeb",
      "#4d8ce4",
      "#3870d8",
      "#2d58be",
      "#2c4ba1",
      "#284280",
      "#1d2a4e",
    ],

    // Mantine's stock `dark` ramp bottoms out around #141414 and renders the
    // body at dark-7 (#242424), which reads as charcoal rather than dark. The
    // ramp below keeps Mantine's light end (0–3, used for text on dark) and
    // deepens the surface end so dark-7 — the body and default `Paper`
    // background — is #111. 8 and 9 stay below it for recessed surfaces, 4–6
    // stay above it for borders, hovers, and elevated variants.
    dark: [
      "#c9c9c9",
      "#b8b8b8",
      "#828282",
      "#696969",
      "#3d3d3d",
      "#333333",
      "#222222",
      "#111111",
      "#0d0d0d",
      "#080808",
    ],
  },
  primaryColor: "brand",
  primaryShade: {
    light: 6,
    dark: 5,
  },

  // Text colour is chosen per background rather than fixed, so a brand-filled
  // surface never renders low-contrast label text.
  autoContrast: true,
  luminanceThreshold: 0.5,

  white: "#fefefe",
  black: "#111",

  fontFamily: `"Stack Sans Text", "Stack Sans Headline", sans-serif`,
  fontSmoothing: true,

  headings: {
    fontFamily: `"Stack Sans Headline", sans-serif`,
    sizes: {
      // rem(), not a bare "36" — Mantine writes this value straight into
      // `--mantine-h1-font-size`, and a unitless number is invalid CSS there.
      h1: { fontSize: rem(36) },
    },
  },
};
