"use client";

import { Stack } from "@peppermint/ui";

import { BitSplit, Caption, Eyebrow, Mono, SectionHeading } from "@/components";
import { formatCompact, formatCount } from "@/lib/format";
import { SOURCE_KIND_LABEL } from "@/modules/core/_shared/labels";

import type { StorySourcesProps } from "./StorySources.types";

import classes from "./StorySources.module.css";

const SPLIT_WIDTH = 72;

/**
 * Who is telling this story, and how many of them are telling it first-hand.
 *
 * The kind word beside each name — syndicator, aggregator, mirror — is the whole
 * basis of the independent count, so it is printed rather than implied. It is
 * the answer to "why does this story appear fifteen times", and without it the
 * reader has no way to tell a second newsroom from a second copy.
 *
 * The heading's aside states both numbers together. `40 items · 12 originals` is
 * a sentence the incumbent cannot say, because it never classified its domains.
 */
export function StorySources({ sources, items, originals }: StorySourcesProps) {
  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={`${formatCount(items)} items · ${formatCount(originals)} originals`}
        title="Who is telling it"
      />

      {sources.length === 0 ? (
        <Caption>No source has carried this story yet.</Caption>
      ) : (
        <ul className={classes.rows}>
          {sources.map((source) => (
            <li className={classes.row} key={source.id}>
              <Caption>{source.name}</Caption>
              <Eyebrow className={classes.kind}>
                {SOURCE_KIND_LABEL[source.kind]}
              </Eyebrow>
              <Mono className={classes.num}>{formatCount(source.items)}</Mono>
              <BitSplit split={source.split} width={SPLIT_WIDTH} />
              <Mono className={`${classes.num} ${classes.reach}`}>
                {source.reach === null ? "—" : formatCompact(source.reach)}
              </Mono>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
