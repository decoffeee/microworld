/**
 * The two grounds the product is drawn on.
 *
 * Deliberately in its own file importing **nothing**. These are plain strings —
 * no Mantine value is evaluated here — so the module has no runtime dependency
 * on `@peppermint/ui` and stays readable from a Server Component, the same rule
 * `colorScheme.ts` follows.
 *
 * ## Every stop is a token
 *
 * Both colours are `--mantine-color-*` variables, so the grounds move with the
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
 * Plain paper. The admin ground carried a 1px dot grid every 14px until it was
 * removed — the pages carry enough of their own texture without a lattice
 * running under them. The dot grid survives as `DOT_GRID_SURFACE`, which the
 * door still uses; the old admin ground is in git history if it is wanted back.
 *
 * One string covering both schemes, because that is the shape the prop takes —
 * the shell paints its root once and does not branch on the scheme.
 */
export const ADMIN_SURFACE = PAPER;

/**
 * Dot grid on paper: a 1px dot every 14px, in the ink ramp's second step, on
 * the ramp's first.
 *
 * The door's brand panel is the one place this is still drawn. It is what makes
 * the split there read — the plain form column against a textured panel — and
 * it is why the panel looks like somewhere rather than like nowhere.
 */
export const DOT_GRID_SURFACE = `radial-gradient(${DOT} 1px, transparent 1px) 0 0 / 14px 14px ${PAPER}`;
