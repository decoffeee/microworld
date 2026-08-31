"use client";

import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Button, Stack, TextInput } from "@peppermint/ui";

import type { ForgotPasswordValues } from "../../auth.types";
import { RefusalAlert } from "../refusal-alert";
import type { ForgotPasswordFieldsProps } from "./forgot-password-fields.types";

/** The same target size as the sign-in form — the two screens are one flow. */
const FIELD_SIZE = "md";

/**
 * One field, one button.
 *
 * ## Why the username and not an email address
 *
 * Because the username is the credential this app signs in with, and asking for
 * an email would invent a second lookup key no API has defined. It would also
 * ask a locked-out person to remember *which* of their addresses the account was
 * opened with — a second thing to get wrong on the screen they reached because
 * they got the first thing wrong. The account already knows where to send the
 * link.
 *
 * ## Why there is no "required" marker
 *
 * There is one field and it is obviously the point of the page. An asterisk here
 * marks a minority of one against a majority of zero.
 *
 * ### Output contract
 *
 * Loading is the button's own pending state. Request-failed is the inline alert
 * under the button, and its retry is the button itself, with the username still
 * in the field. Success is not here — the page swaps this whole component for the acknowledgement, because
 * a form still sitting under a "sent" message invites a second send. Empty /
 * no-results / permission-denied / read-only / archived / conflicting-edits are
 * N/A.
 */
export function ForgotPasswordFields({ failure }: ForgotPasswordFieldsProps) {
  const { form } = useFormInstance<ForgotPasswordValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") handleSubmit();
  };

  return (
    <Stack gap="md">
      <TextInput
        autoComplete="username"
        autoFocus
        // Not a placeholder standing in for the label: it says where the link is
        // going, which is the one thing a person cannot see from the field.
        description="The link goes to the email address on your account."
        label="Username"
        onKeyDown={submitOnEnter}
        placeholder="admin"
        size={FIELD_SIZE}
        {...form.getInputProps("username")}
      />

      <Button
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size={FIELD_SIZE}
        type="button"
      >
        Send reset link
      </Button>

      {/* Under the button that caused it, the same as on sign-in. The two
          screens are one flow and an error that moves between them is one a
          person has to look for twice. */}
      <RefusalAlert message={failure} />
    </Stack>
  );
}
