"use client";

import { LeafIcon } from "@peppermint/ui/icons";

import type { MojitoMarkProps } from "./mojito-mark.types";

/**
 * The product's identity: Phosphor's leaf, filled.
 *
 * ## Why `Leaf` and not `Mint`
 *
 * Phosphor has no mint icon. `Leaf` and `Plant` are the whole of what the set
 * offers, and `Leaf` is the one that reads as the sprig in the drink rather than
 * as a seedling in soil. If a true mint glyph is wanted later it is an SVG to
 * commission, not an icon to import — and this file is the one place that would
 * change.
 *
 * `weight="fill"` because the mark has to hold at 18px in the navbar rail, where
 * the default `regular` outline closes up into a blob. A filled silhouette is
 * legible at every size this is used at.
 *
 * ## Why the wrapper survives
 *
 * This used to be a hand-drawn path, and it would have been shorter to delete
 * the component and put `<LeafIcon weight="fill" />` at all seven call sites.
 * The wrapper stays for two reasons: it keeps the decorative-vs-named
 * `aria-hidden` decision in one place instead of seven (see the `title` prop),
 * and it means the next change of mind about the mark is one file rather than a
 * search.
 *
 * The colour is not set here. The icon draws in `currentColor`, so a caller sets
 * the mark's colour the way it sets text colour, and dark mode needs no branch.
 */
export function MojitoMark({ size = 28, title }: MojitoMarkProps) {
  // Both branches are set explicitly rather than left to the icon library.
  // Phosphor's `IconBase` spreads unknown props onto the `<svg>` but adds no
  // ARIA of its own, so an icon given neither a name nor `aria-hidden` is left
  // to each screen reader's own guess about anonymous graphics.
  return (
    <LeafIcon
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? "img" : undefined}
      size={size}
      weight="fill"
    />
  );
}
