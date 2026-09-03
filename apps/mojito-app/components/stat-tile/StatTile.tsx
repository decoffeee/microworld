"use client";

import { Caption, Eyebrow, Figure, Mono } from "../bit-type";

import type { StatTileProps, StatTilesProps } from "./StatTile.types";

import classes from "./StatTile.module.css";

/**
 * A row of evenly weighted figures, and one tile in it.
 *
 * Every tile is the same shape and size on purpose: the strip is a reference
 * line, not a second anchor, and one tile drawn larger than its neighbours would
 * compete with whatever the page is actually about (DESIGN.md 1.1). A tile is a
 * mono label, a dot-matrix figure, and one line of context.
 *
 * A real `<dl>`: each tile is a term and its description, which is what a screen
 * reader needs to read "Items, 7 days · 2,840" as one fact rather than two
 * stranded strings.
 */
export function StatTiles({ columns = 5, children }: StatTilesProps) {
  return (
    <dl className={classes.strip} data-columns={columns}>
      {children}
    </dl>
  );
}

export function StatTile({
  label,
  value,
  note,
  voice = "figure",
}: StatTileProps) {
  return (
    <div className={classes.tile}>
      <Eyebrow component="dt">{label}</Eyebrow>
      <dd className={classes.value}>
        {voice === "mono" ? (
          <Mono className={classes.mono}>{value}</Mono>
        ) : (
          <Figure className={classes.figure}>{value}</Figure>
        )}
        {note ? <Caption>{note}</Caption> : null}
      </dd>
    </div>
  );
}
