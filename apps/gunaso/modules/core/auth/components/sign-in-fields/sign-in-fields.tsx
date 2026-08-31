"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Alert, Button, PasswordInput, Stack, TextInput } from "@peppermint/ui";
import {
  LockSimpleIcon,
  UserCircleIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import type { SignInValues } from "../../auth.types";
import type { SignInFieldsProps } from "./sign-in-fields.types";

/**
 * A tall target carrying small type.
 *
 * `size="md"` sets the height, the padding and the left section's width — the part a
 * finger or a tired pointer has to hit at a counter terminal. The type inside it is
 * pinned back to `xs` because the two fields are labelled by their placeholder, and a
 * placeholder set at the control's own size reads as filled-in text.
 *
 * `styles.input` rather than `fz`: `fz` would set the wrapper's font size and the
 * `size` variable would still win inside the control.
 */
const FIELD_PROPS = {
  size: "md",
  styles: { input: { fontSize: "var(--mantine-font-size-xs)" } },
} as const;

/** The same treatment on the button, so the block reads as one control stack. */
const BUTTON_PROPS = {
  size: "md",
  styles: { root: { fontSize: "var(--mantine-font-size-xs)" } },
} as const;

/** Sized against the `md` control, not against the text it sits beside. */
const ICON_SIZE = 18;

/**
 * The sign-in fields.
 *
 * A child of `FormWrapper` because the form instance only exists below it —
 * `useFormInstance` throws in the component that renders the wrapper.
 *
 * The refusal is shown **inline above the fields**, not only as a notification.
 * A toast that has already faded leaves an operator staring at a form with no
 * explanation, and this is the one screen where they have nothing else to read.
 */
export function SignInFields({ refusal }: SignInFieldsProps) {
  const { form } = useFormInstance<SignInValues>();
  const { handleSubmit, isLoading } = useFormControls();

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

      {/* No visible label on either field: two fields, named by their placeholder and
          their icon, is the one form where that is not a guess. `aria-label` carries
          the name for anyone who cannot see either — a placeholder alone is not an
          accessible name, and it vanishes the moment typing starts. */}
      <TextInput
        aria-label="Username"
        autoComplete="username"
        autoFocus
        leftSection={<UserCircleIcon aria-hidden size={ICON_SIZE} />}
        placeholder="Username"
        {...FIELD_PROPS}
        {...form.getInputProps("username")}
      />

      <PasswordInput
        aria-label="Password"
        autoComplete="current-password"
        leftSection={<LockSimpleIcon aria-hidden size={ICON_SIZE} />}
        placeholder="Password"
        {...FIELD_PROPS}
        {...form.getInputProps("password")}
        // Enter submits from either field. A two-field form that needs the
        // pointer to finish is slower than the credential is worth.
        onKeyDown={(event) => {
          if (event.key === "Enter") handleSubmit();
        }}
      />

      <Button
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        {...BUTTON_PROPS}
      >
        Sign in
      </Button>
    </Stack>
  );
}
