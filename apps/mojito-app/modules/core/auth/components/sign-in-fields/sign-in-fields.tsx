"use client";

import Link from "next/link";
import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Button,
  Divider,
  Group,
  PasswordInput,
  Stack,
  TextInput,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { FORGOT_PASSWORD_PATH } from "../../auth.constants";
import type { SignInValues } from "../../auth.types";
import { ProviderButtons } from "../provider-buttons";
import type { SignInFieldsProps } from "./sign-in-fields.types";

/**
 * A tall target. `size="md"` sets the height and the padding — the part a
 * finger or a tired pointer has to hit.
 */
const FIELD_SIZE = "md";

/**
 * The sign-in surface below the heading: providers, then credentials.
 *
 * A child of `FormWrapper` because the form instance only exists below it —
 * `useFormInstance` throws in the component that renders the wrapper.
 *
 * ## The order
 *
 * Providers, divider, fields, submit, reset link. The provider block leads
 * because it is the shorter path for anyone it applies to; put it second and
 * everyone reads the longer path first, and some fill it before noticing they
 * did not have to. The divider is what stops the two from reading as one form —
 * without it, two buttons sitting above a username field look like part of it.
 *
 * ## The fields
 *
 * Both carry a real `label`. A placeholder is not an accessible name and it
 * vanishes the moment typing starts; the placeholder here is an example of valid
 * input instead, which is the only thing a placeholder is for.
 *
 * Neither field is marked required, because **both** are — marking every field
 * is a wall of asterisks that distinguishes nothing. The schema still enforces
 * presence, and the message says which one is missing.
 *
 * ## What is deliberately not here
 *
 * **No "remember me".** The session store is in memory with no `persist`, and
 * that is a documented security decision, not an omission — a refresh token in
 * `localStorage` makes every XSS a permanent session theft (`stores/authStore.ts`).
 * A checkbox that cannot keep its promise is worse than no checkbox.
 *
 * **No "create an account".** Accounts here are issued by an administrator.
 *
 * ## The refusal
 *
 * Shown **inline above everything**, not only as a notification, and in one
 * place for both sign-in paths. A toast that has already faded leaves someone
 * staring at a form with no explanation, and this is the one screen with nothing
 * else to read.
 */
export function SignInFields({
  onProviderSelect,
  pendingProvider,
  providers,
  refusal,
}: SignInFieldsProps) {
  const { form } = useFormInstance<SignInValues>();
  const { handleSubmit, isLoading } = useFormControls();

  // Enter submits from either field. A two-field form that needs the pointer to
  // finish is slower than the credential is worth.
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") handleSubmit();
  };

  // One sign-in at a time. Whichever path is in flight locks the other, because
  // two of them racing to write one session is not a state worth having.
  const busy = isLoading || Boolean(pendingProvider);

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

      <ProviderButtons
        disabled={isLoading}
        onSelect={onProviderSelect}
        pending={pendingProvider}
        providers={providers}
      />

      {/* Names the thing below it, rather than saying "or". A divider that reads
          "or" makes the reader work out what the alternative is; this one has
          already told them. */}
      <Divider label="Or sign in with your username" labelPosition="center" />

      <TextInput
        autoComplete="username"
        autoFocus
        disabled={Boolean(pendingProvider)}
        label="Username"
        onKeyDown={submitOnEnter}
        placeholder="admin"
        size={FIELD_SIZE}
        {...form.getInputProps("username")}
      />

      <PasswordInput
        autoComplete="current-password"
        disabled={Boolean(pendingProvider)}
        label="Password"
        onKeyDown={submitOnEnter}
        size={FIELD_SIZE}
        {...form.getInputProps("password")}
      />

      {/*
        The reset link sits below the password field, not inside its label.

        Mantine's `label` takes a node, so putting it there would have been
        shorter — and would have nested an anchor inside a `<label>`, where a
        click both follows the link and focuses the input behind it. The row
        below is the same reading position and costs nothing.

        Right-aligned so the eye finds it on the way *back* from the field it
        just failed to fill, and quiet, because it is the path for the minority.
      */}
      <Group justify="flex-end" mt={`calc(var(--mantine-spacing-xs) * -1)`}>
        <Anchor component={Link} href={FORGOT_PASSWORD_PATH} size="xs">
          Forgot your password?
        </Anchor>
      </Group>

      {/* The page's one primary action, and the only filled button on it. */}
      <Button
        disabled={Boolean(pendingProvider)}
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size={FIELD_SIZE}
        type="button"
      >
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </Stack>
  );
}
