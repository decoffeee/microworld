"use client";

import { useFormInstance } from "@peppermint/admin";
import { DateTimePicker, Group, Stack, Text } from "@peppermint/ui";
import { CalendarBlankIcon } from "@peppermint/ui/icons";

import type { WindowFieldsProps } from "./WindowFields.types";

/**
 * A start and an end, picked on the **Nepal** clock.
 *
 * The values are Mantine's zone-less `YYYY-MM-DD HH:mm:ss` strings, read as
 * Nepal wall time and sent with `+05:45` by `fromNepalWallTime` (`lib/nepal-time.ts`)
 * — never in the browser's zone, because staff abroad would otherwise schedule
 * a sale hours off.
 *
 * The end is **exclusive** on every resource that has one, which the default
 * description says: "to end at Sunday midnight, choose Monday 00:00".
 */
export function WindowFields({
  fromName = "shows_from",
  untilName = "shows_until",
  required,
  fromLabel = "From",
  untilLabel = "Until",
  description = "Nepal time. The end is exclusive — to end at Sunday midnight, choose Monday 00:00.",
  disabled,
}: WindowFieldsProps) {
  const { form } = useFormInstance<Record<string, unknown>>();

  return (
    <Stack gap={4}>
      <Group align="flex-start" grow>
        <DateTimePicker
          clearable={!required}
          disabled={disabled}
          label={fromLabel}
          leftSection={<CalendarBlankIcon size={14} />}
          placeholder={required ? "Pick a start" : "No start — live at once"}
          required={required}
          valueFormat="DD MMM YYYY, HH:mm"
          withAsterisk={required}
          {...form.getInputProps(fromName)}
        />
        <DateTimePicker
          clearable={!required}
          disabled={disabled}
          label={untilLabel}
          leftSection={<CalendarBlankIcon size={14} />}
          placeholder={required ? "Pick an end" : "No end"}
          required={required}
          valueFormat="DD MMM YYYY, HH:mm"
          withAsterisk={required}
          {...form.getInputProps(untilName)}
        />
      </Group>
      <Text c="dimmed" size="xs">
        {description}
      </Text>
    </Stack>
  );
}
