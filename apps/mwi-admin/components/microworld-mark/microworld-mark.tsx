"use client";

import type { MicroworldMarkProps } from "./microworld-mark.types";

/**
 * The product's identity: a dot inside a ring.
 *
 * ## Why this shape
 *
 * Microworld is two words doing one job — the small thing and the whole of it —
 * so the mark is the smallest possible drawing of that: a point held inside a
 * circumference. It is also the app's own drawing language turned into a logo.
 * Every figure on every board here is made of squares and dots
 * (`config/theme/bit.css`), and a mark built from the same two primitives reads
 * as part of the product rather than as something pasted on top of it.
 *
 * A hand-drawn path rather than a Phosphor glyph, which is the opposite of the
 * choice everywhere else in the app. Phosphor is the icon set — a vocabulary of
 * *verbs and objects*, drawn to sit in a row of other icons. A brand mark is
 * neither, and an icon promoted to a logo always looks borrowed. `Globe` and
 * `Planet` were the candidates; both close into an illegible blob at the 18px
 * the navbar rail runs, because an icon carrying continents has detail this
 * slot cannot spend.
 *
 * ## The drawing
 *
 * Two primitives on a 24-unit grid, so every stroke scales with `size` and
 * nothing is pinned to a device pixel:
 *
 * - the ring, `r=9`, stroked at 2 units — thick enough to survive 18px
 * - the dot, `r=3.25`, filled, dead centre
 *
 * The gap between them is deliberate and is the whole mark: close the dot up
 * against the ring and it reads as a filled circle with a halo; open it further
 * and the two stop being one object.
 *
 * The colour is not set here. Both shapes draw in `currentColor`, so a caller
 * sets the mark's colour the way it sets text colour, and dark mode needs no
 * branch.
 *
 * ## Why the wrapper exists
 *
 * It keeps the decorative-vs-named `aria-hidden` decision in one place instead
 * of at every call site (see the `title` prop), and it means the next change of
 * mind about the mark is one file rather than a search.
 */
export function MicroworldMark({ size = 28, title }: MicroworldMarkProps) {
  // Both ARIA branches are set explicitly. An `<svg>` given neither a name nor
  // `aria-hidden` is left to each screen reader's own guess about anonymous
  // graphics — some announce "image", some announce nothing.
  return (
    <svg
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      height={size}
      role={title ? "img" : undefined}
      viewBox="0 0 24 24"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="3.25" fill="currentColor" />
    </svg>
  );
}
