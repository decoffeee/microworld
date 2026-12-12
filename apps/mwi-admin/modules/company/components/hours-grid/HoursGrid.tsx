"use client";

import { useFormInstance } from "@peppermint/admin";
import { Button, Stack, Switch, Table, Text, TimeInput } from "@peppermint/ui";

import {
  COPY_MONDAY_TARGETS,
  HOURS_WHOLE_WEEK_NOTE,
  NO_HOLIDAY_CALENDAR_NOTE,
  WEEKDAYS,
} from "../../company.constants";
import type { HoursFormValues } from "../../company.types";
import type { HoursGridProps } from "./hours-grid.types";

/**
 * The week, as seven rows.
 *
 * ## The integer is never on screen
 *
 * `weekday` is `0` = Monday (Python's convention, not ISO's and not
 * `Date.getDay()`'s). Rows are labelled by name and ordered by the index, so
 * the only place the number exists is the array position — there is no column
 * of integers for anybody to misread, and no `Date` anywhere near this file to
 * derive a name from the wrong base.
 *
 * ## Closed rows clear their times
 *
 * The API nulls them anyway, so leaving values in the boxes of a closed day
 * would be a lie on screen — and worse, a lie that survives a save and comes
 * back looking like data. The switch clears both fields as it disables them.
 *
 * ## "Copy Monday" is the one real effort reduction here
 *
 * A single-vendor shop almost always keeps one working-day schedule, so six of
 * the seven rows are usually the same. The Nepali week works Sunday–Friday, so
 * one press fills Sunday and Tuesday–Friday from Monday and leaves them
 * editable. It does **not** touch Saturday: the weekly holiday is the row that
 * actually differs, and overwriting it would cost more than it saved.
 *
 * ### Output contract
 *
 * Validation errors land per row, on the field they belong to, with the day
 * named — matching `COMPANY_HOURS_INVALID`, which also names the weekday, so a
 * server refusal reads the same as a client one. Pending is the save button's.
 * Empty and request-failed belong to the panel above: there are always exactly
 * seven rows.
 */
export function HoursGrid({ disabled }: HoursGridProps) {
  const { form } = useFormInstance<HoursFormValues>();

  const copyMonday = () => {
    const monday = form.values.rows[0];
    if (!monday) return;

    for (const weekday of COPY_MONDAY_TARGETS) {
      form.setFieldValue(`rows.${weekday}.is_closed`, monday.is_closed);
      form.setFieldValue(`rows.${weekday}.opens_at`, monday.opens_at);
      form.setFieldValue(`rows.${weekday}.closes_at`, monday.closes_at);
    }
  };

  return (
    <Stack gap="sm">
      <Button
        disabled={disabled}
        onClick={copyMonday}
        size="xs"
        style={{ alignSelf: "flex-start" }}
        variant="default"
      >
        Copy Monday to Tuesday–Friday and Sunday
      </Button>

      <Table withTableBorder>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Day</Table.Th>
            <Table.Th w={100}>Closed</Table.Th>
            <Table.Th w={140}>Opens</Table.Th>
            <Table.Th w={140}>Closes</Table.Th>
          </Table.Tr>
        </Table.Thead>

        <Table.Tbody>
          {form.values.rows.map((row, index) => {
            const day = WEEKDAYS[row.weekday] ?? `Day ${index + 1}`;

            return (
              <Table.Tr key={row.weekday}>
                <Table.Td>
                  <Text size="sm">{day}</Text>
                </Table.Td>

                <Table.Td>
                  <Switch
                    aria-label={`${day} closed`}
                    checked={row.is_closed}
                    disabled={disabled}
                    onChange={(event) => {
                      const closed = event.currentTarget.checked;
                      form.setFieldValue(`rows.${index}.is_closed`, closed);
                      if (closed) {
                        form.setFieldValue(`rows.${index}.opens_at`, "");
                        form.setFieldValue(`rows.${index}.closes_at`, "");
                      }
                    }}
                    size="xs"
                  />
                </Table.Td>

                <Table.Td>
                  <TimeInput
                    aria-label={`${day} opens at`}
                    disabled={disabled || row.is_closed}
                    size="xs"
                    {...form.getInputProps(`rows.${index}.opens_at`)}
                  />
                </Table.Td>

                <Table.Td>
                  <TimeInput
                    aria-label={`${day} closes at`}
                    disabled={disabled || row.is_closed}
                    size="xs"
                    {...form.getInputProps(`rows.${index}.closes_at`)}
                  />
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>

      <Text c="dimmed" size="xs">
        {HOURS_WHOLE_WEEK_NOTE}
      </Text>

      <Text c="dimmed" size="xs">
        {NO_HOLIDAY_CALENDAR_NOTE}
      </Text>
    </Stack>
  );
}
