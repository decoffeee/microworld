import type { MantineThemeOverride } from "@peppermint/ui";

export const configThemeMantineMain: MantineThemeOverride = {
  // * COLORS & SHADES
  colors: {
    brand: [
      "#e8f4ff", // 50
      "#cce4ff", // 100
      "#99c8ff", // 200
      "#60aaff", // 300
      "#2d8bff", // 400
      "#0070f3", // 500
      "#005bcc", // 600
      "#0047a3", // 700
      "#00347a", // 800
      "#002252", // 900
      "#00102b", // 950
    ],
  },
  primaryColor: "brand",
  primaryShade: {
    light: 6,
    dark: 5,
  },
  autoContrast: true,
  luminanceThreshold: 0.5,

  white: "#fefefe",
  black: "#111",

  // * FONTS
  fontFamily: `"Stack Sans Headline", sans-serif`,
  fontSmoothing: true,

  headings: {
    fontFamily: `"Stack Sans Headline", sans-serif`,
    sizes: {
      h1: { fontSize: "36" },
    },
  },
};
