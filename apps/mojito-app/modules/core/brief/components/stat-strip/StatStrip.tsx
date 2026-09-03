"use client";

import { Eyebrow, Figure, Mono } from "@/components";

import { formatStat } from "../../brief.utils";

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
          <Eyebrow component="dt">{stat.label}</Eyebrow>
          <dd className={classes.value}>
            <Figure className={classes.figure}>
              {formatStat(stat.value, stat.format)}
            </Figure>
            <Mono className={classes.note}>{stat.note}</Mono>
          </dd>
        </div>
      ))}
    </dl>
  );
}
