"use client";

import { Stack } from "@peppermint/ui";

import { Caption, Eyebrow, Pill, SectionHeading } from "@/components";
import { formatRelative } from "@/lib/format";
import { SIGNAL_LABEL } from "@/modules/core/_shared/labels";

import type { StorySignalsProps } from "./StorySignals.types";

import classes from "./StorySignals.module.css";

/**
 * What the machine noticed about this story on its own.
 *
 * A surface you read, not a notification rule you configure — which is the
 * difference between this and the incumbent's alerts. Nobody set these up; the
 * machine says *this changed*, and the analyst decides whether it matters.
 *
 * The kind is a `Pill`, which here is a state and therefore a `<span>` — reading
 * a signal is not an act, and a lever shaped like this one would invite a click
 * that does nothing (DESIGN.md 1.9).
 */
export function StorySignals({ signals }: StorySignalsProps) {
  return (
    <Stack component="section" gap="sm">
      <SectionHeading aside="what the machine noticed" title="Signals" />

      {signals.length === 0 ? (
        <Caption>The machine has not flagged this story.</Caption>
      ) : (
        <ul className={classes.rows}>
          {signals.map((signal) => (
            <li className={classes.row} key={`${signal.kind}${signal.at}`}>
              <Pill>{SIGNAL_LABEL[signal.kind]}</Pill>
              <Caption>{signal.headline}</Caption>
              <Eyebrow className={classes.when}>
                {formatRelative(signal.at)}
              </Eyebrow>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
