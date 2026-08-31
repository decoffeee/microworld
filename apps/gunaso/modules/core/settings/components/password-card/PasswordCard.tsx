"use client";

import { FormWrapper } from "@peppermint/admin";
import { Alert, Card, Group, Text } from "@peppermint/ui";
import { KeyIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  NO_RESET_NOTICE,
  PASSWORD_CHANGE_CONSEQUENCE,
  PasswordFields,
  passwordChangeSchema,
  useChangePassword,
  type PasswordChangeValues,
} from "@/modules/core/auth";

const ICON_SIZE = 14;

const EMPTY: PasswordChangeValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

/**
 * The one editable act on this page.
 *
 * The consequence is stated **before** the fields, not after a rejection or
 * next to the submit button — an operator who has a second device signed in
 * (a phone left logged in at the front desk, a shared terminal) needs to know
 * that submitting this form ends that session, while there is still time to
 * decide it can wait. `NO_RESET_NOTICE` runs the other direction, after the
 * fields: it answers "what if I don't remember the current one" only once
 * the operator has seen there is no field for that.
 *
 * Built on `FormWrapper` + the auth module's shared `PasswordFields` — the
 * same three inputs the forced-renewal screen uses, because changing a
 * password on your own initiative and having one handed to you are the same
 * act with different framing, not two forms.
 *
 * ### Output contract
 * - loading → the submit button's own pending state (inside `PasswordFields`)
 * - request-failed → a notification from `useAppMutation`, form stays filled
 *   in place — that persistence *is* the retry
 * - empty / no-results → N/A; nothing here is a list
 * - permission-denied → N/A; every signed-in operator may change their own
 *   password
 * - read-only / archived → N/A; the fields are always editable
 * - conflicting-edits → N/A; there is no shared record to collide on
 */
export function PasswordCard() {
  const changePassword = useChangePassword();

  return (
    <Card component="section" padding="md" radius="md" withBorder>
      <Group gap={6} mb="sm">
        <KeyIcon aria-hidden size={ICON_SIZE} />
        <Text fw={600} size="xs" tt="uppercase">
          Change your password
        </Text>
      </Group>

      {/* Consequence first — DESIGN.md Layer 5: state it before the operator
          commits, not after the other device has already gone dark. */}
      <Alert
        color="yellow"
        icon={<WarningIcon aria-hidden size={16} />}
        mb="md"
        variant="light"
      >
        {PASSWORD_CHANGE_CONSEQUENCE}
      </Alert>

      <FormWrapper<PasswordChangeValues>
        finalSubmitFn={async (values) => {
          try {
            await changePassword.mutateAsync(values);
            return { ok: true };
          } catch (error) {
            return {
              ok: false,
              message:
                error instanceof Error
                  ? error.message
                  : "Could not change the password.",
            };
          }
        }}
        initial={EMPTY}
        validation={[passwordChangeSchema]}
      >
        <PasswordFields submitLabel="Change password" />
      </FormWrapper>

      <Text c="dimmed" mt="sm" size="xs">
        {NO_RESET_NOTICE}
      </Text>
    </Card>
  );
}
