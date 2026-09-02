"use client";

import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
} from "@peppermint/ui/icons";

import { formatCount } from "../../brief.utils";

import classes from "./Delta.module.css";
import type { DeltaProps } from "./Delta.types";

const ICON_SIZE = 11;

/**
 * A movement: a glyph for the direction, a mono number for the size.
 *
 * The direction is a glyph as well as a sign so it survives at the sizes the
 * board sets it, and the colour is *only* red when the movement is bad news —
 * an upward arrow on a negative story goes red, the same arrow on a positive
 * one stays ink (DESIGN.md Layer 4: colour carries meaning or nothing).
 */
export function Delta({ value, unit = "", bad = false }: DeltaProps) {
  return (
    <span className={classes.delta} data-bad={bad || undefined}>
      <DirectionGlyph value={value} />
      <span>
        {formatCount(Math.abs(value))}
        {unit}
      </span>
    </span>
  );
}

function DirectionGlyph({ value }: Pick<DeltaProps, "value">) {
  if (value > 0) return <ArrowUpRightIcon aria-label="Up" size={ICON_SIZE} />;
  if (value < 0) {
    return <ArrowDownRightIcon aria-label="Down" size={ICON_SIZE} />;
  }
  return <ArrowRightIcon aria-label="Unchanged" size={ICON_SIZE} />;
}
