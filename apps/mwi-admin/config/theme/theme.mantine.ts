"use client";

import {
  ActionIcon,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Chip,
  ColorSwatch,
  DEFAULT_THEME,
  Indicator,
  Notification,
  Pill,
  Radio,
  RangeSlider,
  ScrollArea,
  ScrollAreaAutosize,
  Slider,
  Stepper,
  Switch,
  Timeline,
} from "@peppermint/ui";
import type { MantineThemeOverride } from "@peppermint/ui";

/**
 * The text colour a filled primary control must use — scheme-aware.
 *
 * Mantine computes the contrast colour for a `filled` variant in JavaScript,
 * once, against the **light** primary shade. That is fine for a hue whose
 * light and dark shades are both mid-toned. It is wrong for `ink`, whose
 * filled shade is near-black in light and near-white in dark: the text is
 * decided as white against the light shade and then painted white on the
 * near-white dark one. The CSS variable below is the same decision made per
 * scheme, so every filled primary control reads it instead — through the
 * component's `vars`, which Mantine applies after its own resolver (a
 * `styles` entry is applied before it and loses).
 */
const PRIMARY_CONTRAST = "var(--mantine-primary-color-contrast)";

/** The app's only corner radius — Mantine's stock `sm`. See "Radius" below. */
const RADIUS = DEFAULT_THEME.radius.sm;

interface FilledProps {
  variant?: string;
  color?: string;
}

/** True for a control that paints the primary ramp's filled shade. */
function paintsPrimaryFilled(props: FilledProps, defaultVariant = "filled") {
  const variant = props.variant ?? defaultVariant;
  return (
    variant === "filled" && (props.color === undefined || props.color === "ink")
  );
}

/**
 * Microworld's override on top of `peppermintTheme`.
 *
 * `AppWrapper` merges this over the shared theme, so only what Microworld decides
 * differently is stated here. What it decides: the product is near-monochrome
 * with one red, and every corner is the same small radius.
 *
 * ## The `ink` ramp
 *
 * The primary colour is not a hue. Shade 8 is the ink the light scheme writes
 * with, shade 1 is the ink the dark scheme writes with, and the steps between
 * are the greys every chart on the Brief counts in — a heatmap cell, a neutral
 * segment, a 7-day mean. They are stated once, here, and read everywhere as
 * `--mantine-color-ink-N`; no module restates a grey.
 *
 * Both ends are slightly warm (`#f4f4f1`, not `#ffffff`) so the ground reads as
 * paper rather than as a screen, and the dot grid drawn on it (`surface.ts`) has
 * something to sit in.
 *
 * ## Red
 *
 * The one accent, and it means *negative* or *urgent* — never decoration.
 * Never stance: polarity is drawn in Mantine's stock `orange` (against) and
 * `blue` (for) ramps, picked per scheme in `bit.css` as the `--bit-stance-*`
 * tokens and validated there — no app override of either ramp is needed, which
 * is why they do not appear below. The
 * ramp is re-cut so the filled shade in light (6) is the red the design was
 * validated with, and the filled shade in dark (5) is one step brighter, which
 * is what the same red needs to hold on a near-black ground.
 *
 * ## Filled text in dark
 *
 * Every filled primary control — button, action icon, avatar, badge, the
 * checkbox tick — has its text variable pointed at Mantine's scheme-aware
 * contrast colour, because the value Mantine computes itself is decided
 * against the light shade only. See `PRIMARY_CONTRAST` above. Without it a
 * dark-scheme button is white on white.
 *
 * ## Radius
 *
 * One radius, everywhere: Mantine's `sm`. `defaultRadius` is `sm`, and every
 * step of the scale (`xs` … `xl`) is collapsed onto that same value, so an
 * explicit `radius="xl"`, a component whose own default is `xl` (Badge,
 * Switch, Radio, Chip, Pill, Slider, Stepper, Timeline), a
 * `var(--mantine-radius-md)` in a CSS Module, and the `@peppermint/admin`
 * shells all land on `sm` too. Buttons and every text input read
 * `defaultRadius`, so they need no entry of their own.
 *
 * The scale is not enough on its own. Badge, Switch, Pill (the chips inside
 * TagsInput and MultiSelect), Chip, Radio, Slider, Stepper, Timeline, Avatar,
 * Indicator and ColorSwatch only read the scale when a `radius` prop is
 * passed; without one their stylesheet falls back to a hard `1000px` pill. So
 * each gets `radius: "sm"` as a default prop below. The scrollbar thumb and a
 * notification's icon have no prop at all and are squared through `styles`.
 *
 * A component that needs no radius at all still states `0`. A Loader is a
 * spinner, not a corner, and keeps its shape.
 *
 * ## Fonts
 *
 * The app's face is Stack Sans Text, for body and headings alike. It is
 * loaded in `root-layout.tsx` and reached as `--font-stack-sans-text` — the
 * variable, not the family name, because `next/font` serves the face under a
 * generated name. Each stack then names the Devanagari companion
 * (`--font-devanagari`, loaded in the same place), so mixed Nepali/English
 * text falls through to a matched face instead of the OS default. The dot-matrix figure face and the mono label
 * face are loaded in `root-layout.tsx` and exposed as `--font-doto` and
 * `--font-mono`; they are voices the Brief uses, not the app's type.
 *
 * `"use client"` because this evaluates `Button.extend()` — a Mantine value —
 * at module scope. It is imported only from `AppProviders`, below the client
 * boundary; never read it from a Server Component (see `colorScheme.ts`).
 */
export const MICROWORLD_THEME: MantineThemeOverride = {
  colors: {
    ink: [
      "#f4f4f1",
      "#e6e6e1",
      "#c8c8c2",
      "#9c9c96",
      "#6a6a66",
      "#4a4a47",
      "#2b2b29",
      "#1a1a19",
      "#0b0b0b",
      "#050505",
    ],
    red: [
      "#fff1ef",
      "#ffdcd8",
      "#ffb9b2",
      "#ff8f84",
      "#ff6a5c",
      "#ff4d3d",
      "#e4352b",
      "#c42a22",
      "#a1221b",
      "#7d1a14",
    ],
  },
  primaryColor: "ink",
  primaryShade: { light: 8, dark: 1 },
  black: "#0b0b0b",

  // Latin face first, then the Devanagari companion, then the shared fallbacks.
  // `var()` inside `font-family` is valid CSS; the variable is set on `<html>`.
  fontFamily: `var(--font-stack-sans-text), var(--font-devanagari), sans-serif`,
  headings: {
    fontFamily: `var(--font-stack-sans-text), var(--font-devanagari), sans-serif`,
  },

  // The motion system collapses to zero under reduced motion; Mantine's own
  // transitions (Drawer, Popover, Collapse) follow the same preference here.
  respectReducedMotion: true,

  defaultRadius: "sm",
  radius: {
    xs: RADIUS,
    sm: RADIUS,
    md: RADIUS,
    lg: RADIUS,
    xl: RADIUS,
  },

  components: {
    Button: Button.extend({
      vars: (_theme, props) =>
        paintsPrimaryFilled(props)
          ? { root: { "--button-color": PRIMARY_CONTRAST } }
          : { root: {} },
    }),
    ActionIcon: ActionIcon.extend({
      vars: (_theme, props) =>
        paintsPrimaryFilled(props)
          ? { root: { "--ai-color": PRIMARY_CONTRAST } }
          : { root: {} },
    }),
    Avatar: Avatar.extend({
      defaultProps: { radius: "sm" },
      vars: (_theme, props) =>
        paintsPrimaryFilled(props, "light")
          ? { root: { "--avatar-color": PRIMARY_CONTRAST } }
          : { root: {} },
    }),
    Badge: Badge.extend({
      defaultProps: { radius: "sm" },
      vars: (_theme, props) =>
        paintsPrimaryFilled(props)
          ? { root: { "--badge-color": PRIMARY_CONTRAST } }
          : { root: {} },
    }),
    Checkbox: Checkbox.extend({
      vars: (_theme, props) =>
        paintsPrimaryFilled(props)
          ? { root: { "--checkbox-icon-color": PRIMARY_CONTRAST } }
          : { root: {} },
    }),
    Chip: Chip.extend({ defaultProps: { radius: "sm" } }),
    ColorSwatch: ColorSwatch.extend({ defaultProps: { radius: "sm" } }),
    Indicator: Indicator.extend({ defaultProps: { radius: "sm" } }),
    Pill: Pill.extend({ defaultProps: { radius: "sm" } }),
    Radio: Radio.extend({ defaultProps: { radius: "sm" } }),
    RangeSlider: RangeSlider.extend({ defaultProps: { radius: "sm" } }),
    Slider: Slider.extend({ defaultProps: { radius: "sm" } }),
    Stepper: Stepper.extend({ defaultProps: { radius: "sm" } }),
    Switch: Switch.extend({ defaultProps: { radius: "sm" } }),
    Timeline: Timeline.extend({ defaultProps: { radius: "sm" } }),
    Notification: Notification.extend({
      styles: { icon: { borderRadius: RADIUS } },
    }),
    ScrollArea: ScrollArea.extend({
      styles: { thumb: { borderRadius: RADIUS } },
    }),
    ScrollAreaAutosize: ScrollAreaAutosize.extend({
      styles: { thumb: { borderRadius: RADIUS } },
    }),
  },
};
