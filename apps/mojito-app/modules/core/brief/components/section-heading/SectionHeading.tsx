"use client";

import { Group } from "@peppermint/ui";

import classes from "../../brief.module.css";

import type { SectionHeadingProps } from "./SectionHeading.types";

/**
 * The line every region opens with: a mono heading on the left, a quiet
 * eyebrow on the right for the unit, the window, or a legend.
 *
 * `h2` by default — the page's `h1` is the visually hidden title in
 * `brief.tsx`, and every region, the hero included, sits one level under it.
 * A region inside a region passes `h3`.
 */
export function SectionHeading({
  title,
  aside,
  level = "h2",
}: SectionHeadingProps) {
  const Heading = level;

  return (
    <Group align="baseline" gap="md" justify="space-between" wrap="nowrap">
      <Heading className={classes.heading}>{title}</Heading>
      {aside ? <span className={classes.eyebrow}>{aside}</span> : null}
    </Group>
  );
}
