"use client";

import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Alert, Button, PasswordInput, Stack, TextInput } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import type { SignInValues } from "../../auth.types";
import type { SignInFieldsProps } from "./sign-in-fields.types";

/**
 * A tall target. `size="md"` sets the height and the padding — the part a
 * finger or a tired pointer has to hit.
 */
const FIELD_SIZE = "md";

/**
 * The sign-in fields.
 *
 * A child of `FormWrapper` because the form instance only exists below it —
 * `useFormInstance` throws in the component that renders the wrapper.
 *
 * Both fields carry a real `label`. A placeholder is not an accessible name and
 * it vanishes the moment typing starts; the placeholders here are examples of
 * valid input instead, which is the only thing a placeholder is for.
 *
 * Neither field is marked required, because **both** are — marking every field
 * is a wall of asterisks that distinguishes nothing. The schema still enforces
 * presence, and the message says which one is missing.
 *
 * The refusal is shown **inline above the fields**, not only as a notification.
 * A toast that has already faded leaves someone staring at a form with no
 * explanation, and this is the one screen with nothing else to read.
 */
export function SignInFields({ refusal }: SignInFieldsProps) {
  const { form } = useFormInstance<SignInValues>();
  const { handleSubmit, isLoading } = useFormControls();

  // Enter submits from either field. A two-field form that needs the pointer to
  // finish is slower than the credential is worth.
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") handleSubmit();
  };

  return (
    <Stack gap="md">
      {refusal ? (
        <Alert
          color="red"
          icon={<WarningIcon size={16} />}
          role="alert"
          variant="light"
        >
          {refusal}
        </Alert>
      ) : null}

      <TextInput
        autoComplete="username"
        autoFocus
        label="Username"
        onKeyDown={submitOnEnter}
        placeholder="admin"
        size={FIELD_SIZE}
        {...form.getInputProps("username")}
      />

      <PasswordInput
        autoComplete="current-password"
        label="Password"
        onKeyDown={submitOnEnter}
        size={FIELD_SIZE}
        {...form.getInputProps("password")}
      />

      <Button
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size={FIELD_SIZE}
      >
        Sign in
      </Button>
    </Stack>
  );
}
