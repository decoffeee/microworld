"use client";

import { Select, Stack, Text } from "@peppermint/ui";

import type { OccurrencePickerProps } from "./occurrence-picker.types";

/**
 * "What is this about?" — the specific event, not the complaint.
 *
 * **The question:** which moment in this complaint's history is this message
 * about?
 *
 * This is the field the whole compose screen is built around. Two
 * notifications of the same purpose, about the same complaint, to the same
 * address collapse into one no matter which occurrence is named here — but
 * naming the specific event is still what the operator uses to say *when* this
 * happened, and it is what a reader of the frozen record later relies on to
 * tell "the response published on the 20th" from "the one published on the
 * 22nd" if the complaint ever needed two.
 *
 * Options arrive already filtered to the selected purpose by the caller — this
 * component never filters or fetches on its own.
 */
export function OccurrencePicker({
  occurrences,
  value,
  onChange,
  error,
}: OccurrencePickerProps) {
  if (occurrences.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        No occurrence of this kind has happened on this complaint yet.
      </Text>
    );
  }

  return (
    <Stack gap={4}>
      <Select
        withAsterisk
        data={occurrences.map((occurrence) => ({
          value: occurrence.id,
          label: `${occurrence.label} · ${occurrence.occurredAtBs}`,
        }))}
        error={error}
        label="What is this about?"
        placeholder="Pick the specific event"
        value={value || null}
        onChange={(next) => onChange(next ?? "")}
      />
      <Text c="dimmed" size="xs">
        The specific event, not the complaint — picking it is what keeps two
        messages about two different moments from being treated as one.
      </Text>
    </Stack>
  );
}
