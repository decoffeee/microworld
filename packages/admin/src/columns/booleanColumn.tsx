"use client";

import { Group, Text } from "@peppermint/ui";
import { CheckIcon, XIcon } from "@peppermint/ui/icons";

import type { BooleanColumnOptions } from "./columns.types.js";
import type { DataTableShellColumn } from "../shells/DataTableShell/index.js";

/**
 * A yes / no cell.
 *
 * Three values, not two: `true`, `false`, and *not known* — which is a different
 * statement from "no" and must not collapse into it.
 *
 * The word always renders. `withIcon` adds a glyph beside it as a second scan
 * channel, never as a replacement: a bare tick column is unreadable to a screen
 * reader and ambiguous the moment two boolean columns sit side by side.
 *
 * Labels are the caller's, because "Yes / No" is rarely the honest pair. Say
 * "Verified / Not verified", "Cleared / Held" — the words a person would use
 * when reading the row aloud.
 */
export function booleanColumn<T extends object>(
  options: BooleanColumnOptions<T>,
): DataTableShellColumn<T> {
  const {
    accessor,
    title,
    trueLabel = "Yes",
    falseLabel = "No",
    unknownLabel = "—",
    width = 110,
    filterable = false,
    withIcon = false,
  } = options;

  return {
    accessor,
    title,
    width,
    key: accessor,
    ...(filterable
      ? {
          filter: {
            type: "select" as const,
            options: [
              { label: trueLabel, value: "true" },
              { label: falseLabel, value: "false" },
            ],
          },
        }
      : {}),
    render: (row: T) => {
      const value = row[accessor];

      if (value == null) {
        return (
          <Text aria-label={`${title}: not known`} c="dimmed" fz="xs">
            {unknownLabel}
          </Text>
        );
      }

      const isTrue = Boolean(value);
      const label = isTrue ? trueLabel : falseLabel;

      if (!withIcon) {
        return <Text fz="xs">{label}</Text>;
      }

      const Icon = isTrue ? CheckIcon : XIcon;

      return (
        <Group gap={6} wrap="nowrap">
          <Icon aria-hidden size={14} />
          <Text fz="xs">{label}</Text>
        </Group>
      );
    },
  };
}
