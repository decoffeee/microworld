"use client";

import Link from "next/link";
import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Anchor,
  Button,
  Checkbox,
  Divider,
  Group,
  PasswordInput,
  Stack,
  TextInput,
} from "@peppermint/ui";
import { LockKeyIcon, UserIcon } from "@peppermint/ui/icons";

import { FORGOT_PASSWORD_PATH } from "../../auth.constants";
import type { SignInValues } from "../../auth.types";
import { ProviderButtons } from "../provider-buttons";
import { RefusalAlert } from "../refusal-alert";
import { useRememberedUsername } from "./sign-in-fields.hooks";
import type { SignInFieldsProps } from "./sign-in-fields.types";

/**
 * A tall target. `size="md"` sets the height and the padding — the part a
 * finger or a tired pointer has to hit.
 */
const FIELD_SIZE = "md";

/** The glyph in each field's left slot, sized to sit inside a `md` control. */
const FIELD_ICON_SIZE = 18;

/**
 * The sign-in surface below the heading: providers, then credentials.
 *
 * A child of `FormWrapper` because the form instance only exists below it —
 * `useFormInstance` throws in the component that renders the wrapper.
 *
 * ## The order
 *
 * Providers, divider, fields, the remember/reset row, submit. The provider block
 * leads because it is the shorter path for anyone it applies to; put it second
 * and everyone reads the longer path first, and some fill it before noticing
 * they did not have to. The divider is what stops the two from reading as one
 * form — without it, two buttons sitting above a username field look like part
 * of it.
 *
 * ## The fields carry no visible label
 *
 * An icon in the left slot and an example in the placeholder, which is the
 * requested look. **They still have a programmatic label** — `aria-label` on
 * each input — because a placeholder is not an accessible name and vanishes the
 * moment typing starts. Without that, a screen reader announces "edit text,
 * blank" twice and the form becomes unusable.
 *
 * The honest cost of dropping the visible label is that a filled field is
 * identified only by its glyph. A person-outline and a key are about as
 * unambiguous as that pairing gets, and the password field additionally
 * announces itself by masking — but it is a real trade, not a free one, and it
 * would not be the right call on a form with eight fields instead of two.
 *
 * Neither field is marked required, because **both** are — marking every field
 * is a wall of asterisks that distinguishes nothing. The schema still enforces
 * presence, and the message says which one is missing.
 *
 * ## The remember/reset row
 *
 * The two live on one line because they are the same kind of thing: the small
 * print of the credential form, read on the way back from a field rather than on
 * the way in. "Remember me" **does not keep you signed in** — see
 * `auth.storage.ts` for what it does and why it cannot do more.
 *
 * ## The refusal
 *
 * Shown inline **under the submit button** — the control that caused it, and
 * where the eye already is — and in one place for both sign-in paths. Inline at
 * all, rather than only as a notification, because a toast that has already
 * faded leaves someone staring at a form with no explanation, and this is the
 * one screen with nothing else to read.
 */
export function SignInFields({
  onProviderSelect,
  onRememberChange,
  pendingProvider,
  providers,
  refusal,
  remember,
}: SignInFieldsProps) {
  const { form } = useFormInstance<SignInValues>();
  const { handleSubmit, isLoading } = useFormControls();

  useRememberedUsername(() => onRememberChange(true));

  // Enter submits from either field. A two-field form that needs the pointer to
  // finish is slower than the credential is worth.
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") handleSubmit();
  };

  // One sign-in at a time. Whichever path is in flight locks the other, because
  // two of them racing to write one session is not a state worth having.
  const providerBusy = Boolean(pendingProvider);

  return (
    <Stack gap="md">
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
        // The accessible name the visible label used to carry. Not optional:
        // without it this input has no name at all.
        aria-label="Username"
        autoComplete="username"
        autoFocus
        disabled={providerBusy}
        leftSection={<UserIcon aria-hidden size={FIELD_ICON_SIZE} />}
        onKeyDown={submitOnEnter}
        placeholder="Username"
        size={FIELD_SIZE}
        {...form.getInputProps("username")}
      />

      <PasswordInput
        aria-label="Password"
        autoComplete="current-password"
        disabled={providerBusy}
        leftSection={<LockKeyIcon aria-hidden size={FIELD_ICON_SIZE} />}
        onKeyDown={submitOnEnter}
        placeholder="Password"
        size={FIELD_SIZE}
        {...form.getInputProps("password")}
      />

      {/*
        The small print of the form, on one line.

        The reset link is not inside the password field's label — Mantine's
        `label` takes a node, so that would have been shorter, and would have
        nested an anchor inside a `<label>` where a click both follows the link
        and focuses the input behind it.

        `wrap="wrap"` because these two strings are long enough to collide on a
        narrow phone, and the row breaking is better than either being clipped.
      */}
      <Group gap="sm" justify="space-between" wrap="wrap">
        <Checkbox
          checked={remember}
          // Says what it keeps. "Remember me" over a store that deliberately
          // holds no session would promise something this app has decided not to
          // do; this promises the thing it actually delivers.
          disabled={providerBusy}
          label="Remember my username"
          onChange={(event) => onRememberChange(event.currentTarget.checked)}
          size="xs"
        />

        <Anchor component={Link} href={FORGOT_PASSWORD_PATH} size="xs">
          Forgot your password?
        </Anchor>
      </Group>

      {/* The page's one primary action, and the only filled button on it. */}
      <Button
        disabled={providerBusy}
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size={FIELD_SIZE}
        type="button"
      >
        Sign in
      </Button>

      {/* The answer to the button, directly under the button. */}
      <RefusalAlert message={refusal} />
    </Stack>
  );
}
