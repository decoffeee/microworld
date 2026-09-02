/**
 * The ground the admin chrome is drawn on.
 *
 * A dot grid on paper: a 1px dot every 14px, in the ink ramp's second step, on
 * the ramp's first. It is the one texture the product has, and it is what makes
 * a chart built from squares look at home — the marks sit on the same lattice
 * the ground does. It replaced a blue-to-pink wash when the product moved to
 * its monochrome language; the reasoning for a gradient ground is in git
 * history if it is ever wanted back.
 *
 * Deliberately in its own file importing **nothing**. These are plain strings —
 * no Mantine value is evaluated here — so the module has no runtime dependency
 * on `@peppermint/ui` and stays readable from a Server Component, the same rule
 * `colorScheme.ts` follows.
 *
 * ## Every stop is a token
 *
 * Both colours are `--mantine-color-*` variables, so the ground moves with the
 * palette. The light steps come from the `ink` ramp in `theme.mantine.ts`; the
 * dark ones from the shared `dark` ramp, whose 8th step is the near-black the
 * Brief's dark scheme was designed on.
 *
 * ## Why `light-dark()` wraps the colours, not the value
 *
 * `light-dark()` takes two *colours*. Wrapping a whole background shorthand in
 * it is invalid CSS and the declaration is dropped, so each colour inside the
 * shorthand is switched on its own: the dot and the paper each pick their
 * scheme, and the geometry is shared.
 *
 * Browser support for `light-dark()` is Chrome 123 / Safari 17.5 / Firefox 120,
 * all 2024. Where it is missing the declaration is dropped and the ground falls
 * back to the flat body colour beneath it — a plain surface, not a broken one.
 */
const DOT =
  "light-dark(var(--mantine-color-ink-2), var(--mantine-color-dark-6))";
const PAPER =
  "light-dark(var(--mantine-color-ink-0), var(--mantine-color-dark-8))";

/**
 * The value handed to `AdminShell`'s `surface` prop.
 *
 * One string covering both schemes, because that is the shape the prop takes —
 * the shell paints its root once and does not branch on the scheme.
 */
export const ADMIN_SURFACE = `radial-gradient(${DOT} 1px, transparent 1px) 0 0 / 14px 14px ${PAPER}`;
