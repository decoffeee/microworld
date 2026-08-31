import type { MojitoMarkProps } from "./mojito-mark.types";

/**
 * The product's identity, drawn rather than imported.
 *
 * A mint leaf: two circular arcs meeting at a point on each end, with the
 * midrib cut out of the fill. That is the whole drawing — no gradient, no
 * second colour, no tile behind it.
 *
 * ## Why an inline path and not an asset
 *
 * It is the first thing on the page a signed-out person sees, and an `<img>` or
 * an `/public` SVG is a second network round-trip that can lose the race to
 * first paint. A brand that flashes in late reads as a page still loading. This
 * one paints with the markup.
 *
 * It also inherits `currentColor`, so a caller sets the mark's colour the same
 * way it sets text colour, and dark mode needs no second file.
 *
 * ## Why the midrib is a hole, not a stroke
 *
 * A stroked midrib has to be painted in whatever colour is *behind* the mark,
 * and the mark sits on three different grounds already — the auth page surface,
 * the navbar, the collapsed rail. Any one constant would be wrong on the other
 * two, and a knockout that is off by one shade is visible.
 *
 * `fillRule="evenodd"` makes it a genuine hole instead, so the ground shows
 * through exactly, whatever the ground is.
 *
 * **The invariant that keeps it a hole is containment, not winding direction.**
 * `evenodd` fills a point when a ray from it crosses the path an odd number of
 * times; it does not care which way either subpath is drawn. A point inside the
 * midrib is inside both subpaths — two crossings, even, unfilled. So the midrib
 * may be drawn in either direction, and the one thing that must stay true is
 * that it lies *entirely within* the leaf. It stops well short of both tips for
 * that reason: the lens is only ~2.4 units wide near the ends of the rib against
 * the rib's own ~1.4, and a midrib run to the tips would break the surface.
 *
 * Do not swap `evenodd` for `nonzero` on the grounds that they are equivalent
 * here. They are not: under `nonzero` the hole survives only if the two subpaths
 * wind in opposite directions, which is a property nothing else in this file
 * enforces.
 *
 * ## Why a leaf
 *
 * `SparkleIcon` was standing in here, and a sparkle is what an interface reaches
 * for when it has nothing to say — it is the house style of every product that
 * has not chosen a mark. The leaf at least names the thing the product is called.
 *
 * Not a Phosphor icon, deliberately. Every other glyph in this app comes from
 * `@peppermint/ui/icons` at a shared weight, and a logo that is drawn from the
 * same set as the toolbar buttons does not read as a logo. The one-off is the
 * point.
 */
export function MojitoMark({ size = 28, title }: MojitoMarkProps) {
  return (
    <svg
      // Decorative unless it is carrying the name alone — see the prop docs.
      aria-hidden={title ? undefined : true}
      fill="none"
      focusable="false"
      height={size}
      role={title ? "img" : undefined}
      viewBox="0 0 24 24"
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      {title ? <title>{title}</title> : null}

      {/*
        Two subpaths in one `d`, so `evenodd` can subtract the second from the
        first.

        1. The leaf — a lens bounded by two arcs of radius 16 between the tips at
           (4,20) and (20,4). The control points sit 8.84 units off each tip,
           which is the circular-arc constant (r × 0.5523) — that is what keeps
           the two edges reading as arcs of the same circle rather than as a
           hand-drawn bulge.
        2. The midrib — a narrow quadrilateral along the same diagonal, stopping
           well short of both tips where the leaf is too thin to hold a hole.
      */}
      <path
        d="M4 20 C4 11.16 11.16 4 20 4 C20 12.84 12.84 20 4 20 Z
           M6.7 18.3 L18.3 6.7 L17.3 5.7 L5.7 17.3 Z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  );
}
