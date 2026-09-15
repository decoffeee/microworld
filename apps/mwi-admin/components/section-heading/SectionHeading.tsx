"use client";

import { Group } from "@peppermint/ui";

import { Eyebrow, Heading } from "../bit-type";

import type { SectionHeadingProps } from "./SectionHeading.types";

/**
 * The line every region opens with: a mono heading on the left, a quiet
 * eyebrow on the right for the unit, the window, or a legend.
 *
 * `h2` by default — a page's `h1` is its own title, and every region sits one
 * level under it. A region inside a region passes `h3`.
 */
export function SectionHeading({
  title,
  aside,
  level = "h2",
}: SectionHeadingProps) {
  return (
    <Group align="baseline" gap="md" justify="space-between" wrap="nowrap">
      <Heading level={level}>{title}</Heading>
      {aside ? <Eyebrow>{aside}</Eyebrow> : null}
    </Group>
  );
}
