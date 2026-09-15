"use client";

import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Button,
  Checkbox,
  Divider,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { LockKeyIcon, UserIcon } from "@peppermint/ui/icons";

import { NO_SELF_SERVICE_RESET } from "../../auth.constants";
import { mfaCodeSchema } from "../../auth.schema";
import type { SignInValues } from "../../auth.types";
import { CodeField } from "../code-field";
import { RefusalAlert } from "../refusal-alert";
import { useRememberedUsername } from "./sign-in-fields.hooks";
import type { SignInFieldsProps } from "./sign-in-fields.types";

/**
 * A tall target. `size="md"` sets the height and the padding — the part a finger
 * or a tired pointer has to hit.
 */
const FIELD_SIZE = "md";

/** The glyph in each field's left slot, sized to sit inside a `md` control. */
const FIELD_ICON_SIZE = 18;

/**
 * The sign-in surface below the heading.
 *
 * A child of `FormWrapper` because the form instance only exists below it —
 * `useFormInstance` throws in the component that renders the wrapper.
 *
 * ## The order
 *
 * Fields, the remember/reset row, submit, then the answer. There is **one way
 * in** — a username and password issued by whoever runs the store — so there is
 * nothing above the fields and nothing to divide them from. The clone this came
 * from led with Google and Apple buttons; `authenticate` has no OAuth exchange,
 * and a provider button on a door that cannot open that way is worse than no
 * button.
 *
 * ## The MFA step appears here, not on a route
 *
 * §3: *"you may send `otp_code` on the FIRST `login` and succeed in one call.
 * The two-step form … is what happens when you omit it; **both are valid**."*
 *
 * So the code field is revealed **in place**, below the password, with the
 * credentials still filled. A route would mean holding a password across a
 * navigation to ask one question, and it would make the common case — a browser
 * that autofills the code, which succeeds in one call — impossible to express.
 *
 * Once revealed, the two credential fields go **read-only rather than hidden**.
 * They are what is being confirmed; hiding them would leave the person unable to
 * check the username they are about to prove ownership of, and re-enabling them
 * invites an edit that silently invalidates the code they just typed.
 *
 * ## The fields carry no visible label
 *
 * An icon in the left slot and an example in the placeholder. **They still have
 * a programmatic label** — `aria-label` on each input — because a placeholder is
 * not an accessible name and vanishes the moment typing starts. Without it a
 * screen reader announces "edit text, blank" twice and the form is unusable.
 *
 * The honest cost is that a filled field is identified only by its glyph. A
 * person-outline and a key are about as unambiguous as that pairing gets, and
 * the password field additionally announces itself by masking — but it is a real
 * trade, and it would be the wrong call on a form with eight fields.
 *
 * Neither field is marked required, because **both** are — marking every field
 * is a wall of asterisks that distinguishes nothing.
 *
 * ## No reset link, and a sentence instead
 *
 * `authenticate` §1: *"There is no registration, invitation, or forgot-password
 * flow."* The clone linked to `/forgot-password`, which promised an email that
 * nothing sends. The route is gone and this line replaces it — it names **who**
 * can help, which is the only actionable thing there is to say.
 *
 * ### Output contract
 *
 * Loading is the submit button's own pending state. Request-failed is the one
 * inline alert below the button, and its retry is the form, still filled.
 * Empty / no-results / permission-denied / read-only / archived /
 * conflicting-edits are N/A: this page reads nothing and owns one record that
 * does not exist yet.
 */
export function SignInFields({
  mfaRequired,
  onRememberChange,
  refusal,
  remember,
}: SignInFieldsProps) {
  const { form } = useFormInstance<SignInValues>();
  const { handleSubmit, isLoading } = useFormControls();

  useRememberedUsername(() => onRememberChange(true));

  /**
   * Submit, with the code checked here rather than in the schema.
   *
   * `signInSchema` cannot enforce the code, because it has to accept an empty
   * one on the first submit — every account without MFA sends nothing there —
   * and `FormWrapper` captures `validation` once at mount, so it cannot be
   * swapped for a stricter schema when the step appears. That leaves this
   * component, which is the only place that has both the form instance and the
   * two submit paths.
   *
   * Without the check, a blank or half-typed code posts, the server answers
   * `AUTH_MFA_REQUIRED` a second time, and the screen sets a flag that is
   * already set — nothing moves and nothing is said. A person who hits Enter
   * one field early gets a button that appears dead.
   *
   * Only the length is checked, not the characters: `CodeField` is a
   * `PinInput type="number"`, which filters non-digits out of both typing and
   * paste, so the value is already digits-only by the time it gets here. The
   * schema's space-stripping transform has nothing to strip on this path, and
   * writing a normalised value back with `setFieldValue` before calling
   * `handleSubmit` in the same tick would submit the stale one anyway.
   */
  const submit = () => {
    if (mfaRequired) {
      const parsed = mfaCodeSchema.safeParse({ code: form.values.otpCode });
      if (!parsed.success) {
        form.setFieldError(
          "otpCode",
          parsed.error.issues[0]?.message ??
            "Enter the six digits from your authenticator app.",
        );
        return;
      }
    }

    handleSubmit();
  };

  // Enter submits from any field. A form this short that needs the pointer to
  // finish is slower than the credential is worth.
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") submit();
  };

  return (
    <Stack gap="md">
      <TextInput
        // The accessible name the visible label used to carry. Not optional:
        // without it this input has no name at all.
        aria-label="Username"
        autoComplete="username"
        autoFocus={!mfaRequired}
        leftSection={<UserIcon aria-hidden size={FIELD_ICON_SIZE} />}
        onKeyDown={submitOnEnter}
        placeholder="Username"
        // Read-only, not disabled: a disabled input is skipped by the keyboard
        // and dimmed past comfortable reading, and this is the value the person
        // is being asked to confirm ownership of.
        readOnly={mfaRequired}
        size={FIELD_SIZE}
        {...form.getInputProps("username")}
      />

      <PasswordInput
        aria-label="Password"
        autoComplete="current-password"
        leftSection={<LockKeyIcon aria-hidden size={FIELD_ICON_SIZE} />}
        onKeyDown={submitOnEnter}
        placeholder="Password"
        readOnly={mfaRequired}
        size={FIELD_SIZE}
        {...form.getInputProps("password")}
      />

      {mfaRequired ? (
        <>
          {/* Names what happened, rather than saying "or". The divider is what
              stops the code field reading as a third credential — it is a
              second step in the same act, and the label says so. */}
          <Divider
            label="One more step"
            labelPosition="center"
            mt={4}
            mb={-4}
          />
          <CodeField autoFocus disabled={isLoading} name="otpCode" />
        </>
      ) : null}

      {/*
        The small print of the form, on one line.

        `wrap="wrap"` because these two strings are long enough to collide on a
        narrow phone, and the row breaking is better than either being clipped.
      */}
      <Group gap="sm" justify="space-between" wrap="wrap">
        <Checkbox
          checked={remember}
          // Says what it keeps. "Remember me" over a store that deliberately
          // holds no session would promise something this app has decided not
          // to do; this promises the thing it actually delivers.
          label="Remember my username"
          onChange={(event) => onRememberChange(event.currentTarget.checked)}
          size="xs"
        />
      </Group>

      {/* The page's one primary action, and the only filled button on it. Its
          label changes with the step, because "Sign in" under a code field
          reads as a second attempt at the first thing. */}
      <Button
        fullWidth
        loading={isLoading}
        onClick={submit}
        size={FIELD_SIZE}
        type="button"
      >
        {mfaRequired ? "Confirm and sign in" : "Sign in"}
      </Button>

      {/* The answer to the button, directly under the button. */}
      <RefusalAlert message={refusal} />

      {/* Last, and quiet. It is the way out for the one person the uniform
          refusal cannot help — and it is a statement, not a link, because there
          is no self-service reset to link to. */}
      <Text c="dimmed" size="xs" ta="center">
        {NO_SELF_SERVICE_RESET}
      </Text>
    </Stack>
  );
}
