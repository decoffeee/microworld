"use client";

import classes from "./CellBar.module.css";
import type { CellBarProps, CellSwatchProps, CellTone } from "./CellBar.types";
import { allotCells } from "./CellBar.utils";

const CELL = 6;
const GAP = 2;

const TONE_CLASS: Record<CellTone, string | undefined> = {
  ink: classes.ink,
  mid: classes.mid,
  faint: classes.faint,
};

/**
 * Parts of a whole as one row of squares.
 *
 * The overview's only chart mark, used three ways: a split (published / draft
 * / archived), a meter against a total (live campaigns of all campaigns), and
 * a meter against a limit (stock against its threshold). All three are the
 * same drawing — ordered parts, shared out in whole cells — so they are one
 * component.
 *
 * Squares on the lattice, ink density for identity, no chart library
 * (`design-system.md` §5, "Charts are squares"). A whole of zero draws every
 * cell faint: an empty track, not a full one.
 */
export function CellBar({
  parts,
  cells,
  cell = CELL,
  fluid = false,
  label,
}: CellBarProps) {
  const step = cell + GAP;
  const width = cells * step - GAP;
  const allotted = allotCells(
    parts.map((part) => part.value),
    cells,
  );
  const tones = parts.flatMap((part, index) =>
    Array.from({ length: allotted[index] ?? 0 }, () => part.tone),
  );

  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={fluid ? `${classes.root} ${classes.fluid}` : classes.root}
      height={fluid ? undefined : cell}
      role={label ? "img" : undefined}
      shapeRendering="crispEdges"
      viewBox={`0 0 ${width} ${cell}`}
      width={fluid ? undefined : width}
    >
      {Array.from({ length: cells }, (_unused, index) => (
        <rect
          className={TONE_CLASS[tones[index] ?? "faint"]}
          height={cell}
          key={index}
          width={cell}
          x={index * step}
          y={0}
        />
      ))}
    </svg>
  );
}

/** One cell in a tone — the legend's key to a `CellBar`. Decorative. */
export function CellSwatch({ tone }: CellSwatchProps) {
  return (
    <svg
      aria-hidden
      className={classes.root}
      height={CELL}
      shapeRendering="crispEdges"
      viewBox={`0 0 ${CELL} ${CELL}`}
      width={CELL}
    >
      <rect className={TONE_CLASS[tone]} height={CELL} width={CELL} />
    </svg>
  );
}
