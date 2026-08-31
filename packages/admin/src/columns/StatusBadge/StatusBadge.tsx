"use client";

import { Badge } from "@peppermint/ui";

import type { StatusBadgeProps } from "./StatusBadge.types.js";

/**
 * A status, rendered as a fact.
 *
 * The badge is the shape this system reserves for state — never for an action
 * (.claude/DESIGN.md §1.9). Nothing here is clickable, and a badge that opens a
 * menu is a bug in the caller, not a variant of this component.
 *
 * **Colour is never the only channel.** The label always renders, so the value
 * survives greyscale, colour-blindness, and a screen reader. Colour is the
 * second channel and position is the third.
 *
 * An unrecognised value is shown verbatim in `gray` rather than dropped — when
 * the server grows a status the UI has not been taught, the operator must see
 * that something changed instead of reading an empty cell.
 */
export function StatusBadge<TStatus extends string = string>({
  value,
  tones,
  size = "xs",
  emptyLabel = "—",
}: StatusBadgeProps<TStatus>) {
  if (value == null) {
    return (
      <Badge color="gray" size={size} variant="light">
        {emptyLabel}
      </Badge>
    );
  }

  const tone = tones[value];

  if (!tone) {
    return (
      <Badge color="gray" size={size} title={`Unrecognised status: ${value}`}>
        {value}
      </Badge>
    );
  }

  return (
    <Badge
      color={tone.color}
      size={size}
      title={tone.description}
      variant="light"
    >
      {tone.label}
    </Badge>
  );
}
