/**
 * The ground the admin chrome is drawn on.
 *
 * A wash rather than a flat fill: blue at one corner, the neutral ground through
 * the middle, pink at the other. It reads as light *falling* across the page
 * instead of as a panel someone tinted, which is the difference between a
 * gradient that flatters the work on top of it and one that competes.
 *
 * Deliberately in its own file importing **nothing**. These are plain strings —
 * no Mantine value is evaluated here — so the module has no runtime dependency
 * on `@peppermint/ui` and stays readable from a Server Component, the same rule
 * `colorScheme.ts` follows.
 *
 * ## Both ends are tokens
 *
 * Every stop is a `--mantine-color-*` variable, so the wash moves with the
 * palette instead of pinning two hex values the design system does not know
 * about. Tuning it is a matter of changing a shade number here.
 *
 * The two ends are not on the same step, and that is not an oversight: `blue-0`
 * against `pink-1`. Mantine's ramps are even in *lightness*, not in perceived
 * strength, and blue reads heavier than pink at the same index — matched by
 * number, the blue corner pulls the eye and the wash stops being symmetric.
 *
 * ## Why dark is not the same gradient
 *
 * It is the same *story* — blue, neutral, pink, along the same axis — built
 * differently, because saturation does not survive the trip. A tint that reads
 * as "barely there" against white reads as neon against near-black: `blue-0`
 * over `gray-0` is a whisper, and `blue-9` over `dark-8` is a bruise.
 *
 * So the dark stops are **mixed into the ground** rather than laid on it. Each
 * end is 85% `dark-8` with a deep hue folded in, which keeps the wash at the
 * same subjective strength as the light one instead of the same numeric one.
 *
 * `color-mix()` in `oklab` because mixing in sRGB darkens through a muddy middle
 * — the two ends would go grey before they went blue or pink.
 *
 * Browser support for `color-mix()` is Chrome 111 / Safari 16.2 / Firefox 113,
 * all 2023. Where it is missing the declaration is dropped and the ground falls
 * back to the flat colour beneath it, which is the pre-gradient appearance
 * rather than a broken one.
 */
const LIGHT_WASH =
  "linear-gradient(140deg, var(--mantine-color-blue-0) 0%, var(--mantine-color-gray-0) 45%, var(--mantine-color-pink-1) 100%)";

const DARK_WASH =
  "linear-gradient(140deg, color-mix(in oklab, var(--mantine-color-dark-8) 85%, var(--mantine-color-blue-9)) 0%, var(--mantine-color-dark-8) 45%, color-mix(in oklab, var(--mantine-color-dark-8) 85%, var(--mantine-color-pink-9)) 100%)";

/**
 * The value handed to `AdminShell`'s `surface` prop.
 *
 * One string covering both schemes, because that is the shape the prop takes —
 * the shell paints its root once and does not branch on the scheme.
 */
export const ADMIN_SURFACE = `light-dark(${LIGHT_WASH}, ${DARK_WASH})`;
