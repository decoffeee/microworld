"use client";

import { formatStat } from "../../brief.utils";

import board from "../../brief.module.css";
import classes from "./StatStrip.module.css";
import type { StatStripProps } from "./StatStrip.types";

/**
 * Six figures in a row, deliberately even-weighted.
 *
 * Every tile is the same shape and size so none of them competes with the hero
 * above; the strip is a reference line, not a second anchor. A tile is a mono
 * label, a dot-matrix figure, and one line of context — no delta arrows here,
 * because the context line already says "+11 vs last week" in words.
 */
export function StatStrip({ stats }: StatStripProps) {
  return (
    <dl className={classes.strip}>
      {stats.map((stat) => (
        <div className={classes.tile} key={stat.key}>
          <dt className={board.eyebrow}>{stat.label}</dt>
          <dd className={classes.value}>
            <span className={[board.figure, classes.figure].join(" ")}>
              {formatStat(stat.value, stat.format)}
            </span>
            <span className={[board.mono, classes.note].join(" ")}>
              {stat.note}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
