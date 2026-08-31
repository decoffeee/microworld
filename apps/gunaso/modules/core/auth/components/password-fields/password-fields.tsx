"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Button,
  Group,
  PasswordInput,
  Progress,
  Stack,
  Text,
} from "@peppermint/ui";

import { PASSWORD_MIN_LENGTH, PASSWORD_RULE } from "../../auth.constants";
import type { PasswordChangeValues } from "../../auth.types";
import type { PasswordFieldsProps } from "./password-fields.types";

/**
 * How much of the length requirement is met, 0–100.
 *
 * Deliberately **not** a strength estimator. A meter that scores entropy tells
 * the operator a number they cannot act on and that the server does not check;
 * this one measures the single rule that will actually reject them.
 */
function lengthProgress(value: string): number {
  return Math.min(100, Math.round((value.length / PASSWORD_MIN_LENGTH) * 100));
}

/**
 * Current / new / confirm, shared by the forced renewal screen and settings.
 *
 * A child of `FormWrapper`; `useFormInstance` throws above it.
 */
export function PasswordFields({ submitLabel }: PasswordFieldsProps) {
  const { form } = useFormInstance<PasswordChangeValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const next = form.getValues().newPassword ?? "";
  const progress = lengthProgress(next);
  const met = next.length >= PASSWORD_MIN_LENGTH;

  return (
    <Stack gap="md">
      <PasswordInput
        autoComplete="current-password"
        description="The one you were given."
        label="Current password"
        {...form.getInputProps("currentPassword")}
      />

      <Stack gap={6}>
        <PasswordInput
          autoComplete="new-password"
          description={PASSWORD_RULE}
          label="New password"
          {...form.getInputProps("newPassword")}
        />
        {next.length > 0 ? (
          <Group gap="xs" wrap="nowrap">
            <Progress
              aria-label="Length requirement"
              color={met ? "teal" : "yellow"}
              flex={1}
              size="xs"
              value={progress}
            />
            {/* The words carry the state; the bar's colour only reinforces it. */}
            <Text c={met ? "teal" : "dimmed"} size="xs">
              {met
                ? "Long enough"
                : `${PASSWORD_MIN_LENGTH - next.length} more`}
            </Text>
          </Group>
        ) : null}
      </Stack>

      <PasswordInput
        autoComplete="new-password"
        label="Confirm the new password"
        {...form.getInputProps("confirmPassword")}
      />

      <Button fullWidth loading={isLoading} onClick={() => handleSubmit()}>
        {submitLabel}
      </Button>
    </Stack>
  );
}
