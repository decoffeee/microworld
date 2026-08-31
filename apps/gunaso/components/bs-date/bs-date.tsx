"use client";

import { Stack, Text } from "@peppermint/ui";

import type { BsDateProps } from "./bs-date.types";

/**
 * One instant, in both calendars.
 *
 * **The question:** when did this happen, in the calendar I work in and the one
 * everyone else quotes?
 *
 * Bikram Sambat leads and Gregorian is dimmed beneath or bracketed after. Staff
 * work in BS; every neighbouring system — email, the bank, the ministry's own
 * federal reporting — quotes AD back at them. Both have to be readable without
 * a conversion in the operator's head, and the working calendar has to be the
 * one the eye lands on.
 *
 * The two strings are never rendered as though they were two dates. They are one
 * instant written twice, which is why they share a line or stack tightly rather
 * than sitting in separate labelled fields.
 *
 * Nothing here parses or converts. The API sends both, already formatted; a
 * browser-side BS conversion would be a second implementation of a calendar
 * whose rules are a lookup table, and it would disagree with the server on the
 * days that matter.
 */
export function BsDate({
  bs,
  ad,
  variant = "stacked",
  emptyLabel = "—",
  size = "xs",
}: BsDateProps) {
  if (!bs && !ad) {
    return (
      <Text aria-label={emptyLabel} c="dimmed" size={size} title={emptyLabel}>
        {emptyLabel}
      </Text>
    );
  }

  // Either half can be missing on its own — a draft has neither, and a
  // system-internal timestamp has no BS companion at all. Fall back to whichever
  // exists rather than rendering an empty half that reads as a bug.
  if (!bs || !ad) {
    return <Text size={size}>{bs ?? ad}</Text>;
  }

  if (variant === "inline") {
    return (
      <Text size={size}>
        {bs}{" "}
        <Text c="dimmed" component="span" inherit>
          ({ad})
        </Text>
      </Text>
    );
  }

  return (
    <Stack gap={0}>
      <Text size={size}>{bs}</Text>
      <Text c="dimmed" fz={10}>
        {ad}
      </Text>
    </Stack>
  );
}
