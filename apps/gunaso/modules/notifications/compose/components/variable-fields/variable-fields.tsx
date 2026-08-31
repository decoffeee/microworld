"use client";

import { useFormInstance } from "@peppermint/admin";
import { Stack, Text, TextInput } from "@peppermint/ui";

import { VARIABLE_LABELS } from "../../notification-compose.constants";
import type { NotificationComposeFormValues } from "../../notification-compose.types";
import type { VariableFieldsProps } from "./variable-fields.types";

/**
 * "Values this wording needs" — one field per placeholder the active
 * template's own wording actually references, and no others.
 *
 * **The question:** what does *this specific message* need to say, and where
 * does each fact come from?
 *
 * `variableKeys` comes from `NotificationTemplate.variables` — the set of
 * fields rendered here is generated from that array, never hand-picked or
 * guessed by this component. A template that references three placeholders
 * shows three fields; one that references five shows five, and neither this
 * component nor its caller special-cases a purpose by name to decide which
 * fields belong.
 *
 * Values are pre-filled from the complaint and the selected occurrence by the
 * caller the moment either changes (see `ComposeForm`'s occurrence and purpose
 * handlers) — this component only renders the inputs and lets the operator
 * review or correct them before sending, it never resolves a value itself.
 */
export function VariableFields({ variableKeys, errors }: VariableFieldsProps) {
  const { form } = useFormInstance<NotificationComposeFormValues>();

  if (variableKeys.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        This wording has no placeholders to fill in.
      </Text>
    );
  }

  return (
    <Stack gap="md">
      {variableKeys.map((key) => (
        <TextInput
          key={key}
          withAsterisk
          error={errors?.[key]}
          label={VARIABLE_LABELS[key] ?? key}
          value={form.values.variables[key] ?? ""}
          onChange={(event) =>
            form.setFieldValue(`variables.${key}`, event.currentTarget.value)
          }
        />
      ))}
      <Text c="dimmed" size="xs">
        These fields come from the template itself — generated from what the
        wording actually references, never guessed.
      </Text>
    </Stack>
  );
}
