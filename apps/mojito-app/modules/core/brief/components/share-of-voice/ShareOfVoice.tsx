"use client";

import { Stack } from "@peppermint/ui";

import { Delta } from "../delta";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./ShareOfVoice.module.css";
import type { ShareOfVoiceProps } from "./ShareOfVoice.types";

const BAR_WIDTH = 300;
const CELL = 6;
const GAP = 2;

/**
 * The subject against its category, as ranked rows of cells.
 *
 * The subject is set in ink and everyone else in a grey step, so the row that
 * matters reads first without a label saying so. The subject's delta goes red
 * when the gain is bad news — share of voice rises during a recall, and a
 * green arrow on that number would be a lie.
 */
export function ShareOfVoice({ share }: ShareOfVoiceProps) {
  const cells = Math.floor((BAR_WIDTH + GAP) / (CELL + GAP));
  const drawnWidth = cells * (CELL + GAP) - GAP;
  // Ranked here, not trusted from the wire: the list claims an order.
  const rows = [...share.rows].sort((a, b) => b.sharePct - a.sharePct);

  return (
    <Stack component="section" gap="sm">
      <SectionHeading aside="category · 7d" title="Share of voice" />

      <ol className={classes.rows}>
        {rows.map((row) => {
          const filled = Math.round((row.sharePct / 100) * cells);
          return (
            <li className={classes.row} key={row.name}>
              <div className={classes.line}>
                <span
                  className={classes.name}
                  data-subject={row.isSubject || undefined}
                >
                  {row.name}
                </span>
                <span className={classes.value}>
                  <span className={[board.figure, classes.figure].join(" ")}>
                    {row.sharePct}%
                  </span>
                  <Delta
                    bad={row.isSubject && row.deltaPoints > 0}
                    value={row.deltaPoints}
                  />
                </span>
              </div>
              <svg
                aria-hidden
                className={classes.bar}
                shapeRendering="crispEdges"
                viewBox={`0 0 ${drawnWidth} ${CELL}`}
              >
                {Array.from({ length: cells }, (_, index) => (
                  <rect
                    className={
                      index < filled
                        ? row.isSubject
                          ? classes.ink
                          : classes.grey
                        : classes.track
                    }
                    height={CELL}
                    key={index}
                    width={CELL}
                    x={index * (CELL + GAP)}
                    y={0}
                  />
                ))}
              </svg>
            </li>
          );
        })}
      </ol>

      <p className={board.caption}>{share.reading}</p>
    </Stack>
  );
}
