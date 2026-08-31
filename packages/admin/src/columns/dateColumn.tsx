"use client";

import { Stack, Text } from "@peppermint/ui";
import { CalendarDotIcon } from "@peppermint/ui/icons";

import type { DateColumnOptions } from "./columns.types.js";
import type { DataTableShellColumn } from "../shells/DataTableShell/index.js";

/**
 * Rendered wherever a date is absent.
 *
 * An absence is a fact with a cause — "not registered yet", "never signed in" —
 * so the caller names it and the em dash carries the name as its accessible
 * label. A bare blank cell reads as a rendering failure.
 */
function AbsentDate({ label }: { label: string }) {
  return (
    <Text aria-label={label} c="dimmed" size="xs" title={label}>
      —
    </Text>
  );
}

/**
 * A date cell, optionally in both calendars.
 *
 * With `bsAccessor` set the cell is two lines with **Bikram Sambat leading** and
 * the Gregorian date dimmed beneath it. That order is deliberate: staff work in
 * BS, while every neighbouring system quotes AD back at them, so both have to be
 * on screen and the working calendar has to be the one the eye lands on.
 *
 * The value is rendered as given. This API sends dates pre-formatted alongside a
 * `<field>_bs` companion, and re-parsing an ISO string in the browser silently
 * re-times it into the viewer's timezone — which for a Nepal-time incident date
 * is a wrong answer, not a cosmetic one. Pass `format` when a module genuinely
 * holds a raw value.
 */
export function dateColumn<T extends object>(
  options: DateColumnOptions<T>,
): DataTableShellColumn<T> {
  const {
    accessor,
    title,
    bsAccessor,
    width = 130,
    filterable = false,
    emptyLabel = "No date",
    format = (value: unknown) => String(value),
  } = options;

  return {
    accessor,
    title,
    width,
    key: accessor,
    icon: CalendarDotIcon,
    ...(filterable
      ? { filter: { type: "date" as const, placeholder: "Pick a date" } }
      : {}),
    render: (row: T) => {
      const primary = row[accessor];

      if (primary == null || primary === "") {
        return <AbsentDate label={emptyLabel} />;
      }

      if (!bsAccessor) {
        return <Text fz="xs">{format(primary)}</Text>;
      }

      const bs = row[bsAccessor];

      // The BS companion can be missing on a row whose AD date is present —
      // a draft, or a field the backend does not pair. Fall back to one line
      // rather than rendering an empty second row that looks like a bug.
      if (bs == null || bs === "") {
        return <Text fz="xs">{format(primary)}</Text>;
      }

      return (
        <Stack gap={0}>
          <Text fz="xs">{String(bs)}</Text>
          <Text c="dimmed" fz={10}>
            {format(primary)}
          </Text>
        </Stack>
      );
    },
  };
}
