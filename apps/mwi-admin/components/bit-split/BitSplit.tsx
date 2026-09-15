"use client";

import classes from "./BitSplit.module.css";
import type { BitSplitProps } from "./BitSplit.types";

const CELL = 4;
const GAP = 2;

/**
 * Sentiment share as a row of cells: red for negative, grey for neutral, ink
 * for positive, left to right.
 *
 * A proportion bar built from squares rather than a filled rect, so it sits on
 * the same lattice as every other mark on the board. The cell count is what
 * the width allows; each share rounds to whole cells, so the three can be off
 * by one cell from their true proportion — the exact numbers are in the
 * accessible name and, where they matter, beside the bar.
 *
 * ## Nothing renders this yet
 *
 * It arrived with the rest of the drawing language and has no call site in this
 * admin. It is kept rather than deleted because the shape it draws — three
 * ordered parts of a whole, on the lattice — is the shape an order queue wants
 * (unpaid / partial / paid, or pending / in flight / done), and the largest-
 * remainder rounding that keeps the cell count honest is the part that would
 * otherwise be rewritten from scratch.
 *
 * If Phase 8's dashboard ships without reaching for it, delete it then. An
 * unused component that survives two features it could have served is not being
 * kept — it is being ignored.
 */
export function BitSplit({ split, width, cell = CELL }: BitSplitProps) {
  const step = cell + GAP;
  const total = Math.max(1, Math.floor((width + GAP) / step));
  const negative = Math.round((split.negative / 100) * total);
  const neutral = Math.round((split.neutral / 100) * total);
  const drawnWidth = total * step - GAP;
  // A split with no shares at all has nothing to say; every cell is neutral
  // rather than falling through to "positive".
  const nothing = split.negative + split.neutral + split.positive === 0;

  const cells = Array.from({ length: total }, (_, index) => {
    const tone = nothing
      ? classes.neutral
      : index < negative
        ? classes.negative
        : index < negative + neutral
          ? classes.neutral
          : classes.positive;
    return (
      <rect
        className={tone}
        height={cell}
        key={index}
        width={cell}
        x={index * step}
        y={0}
      />
    );
  });

  return (
    <svg
      aria-label={`${split.negative}% negative, ${split.neutral}% neutral, ${split.positive}% positive`}
      className={classes.root}
      height={cell}
      role="img"
      shapeRendering="crispEdges"
      viewBox={`0 0 ${drawnWidth} ${cell}`}
      width={drawnWidth}
    >
      {cells}
    </svg>
  );
}
