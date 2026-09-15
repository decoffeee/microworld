"use client";

import { useFormInstance } from "@peppermint/admin";
import { PinInput, Stack, Text } from "@peppermint/ui";

import type { CodeFieldProps } from "./code-field.types";

/** Six digits, and the contract says six: a 6-digit TOTP on a 30-second period. */
const CODE_LENGTH = 6;

/**
 * The authenticator code — the one field in the app with a fixed, documented
 * format.
 *
 * ## Why `PinInput` and not a `TextInput`
 *
 * The length is **known and constant** (`authenticate` §3: *"a 6-digit numeric
 * TOTP (30-second period, replay-protected)"*), which is exactly the case a
 * segmented input is for. It shows how many digits are wanted before any are
 * typed, it advances on its own, and it takes a paste of `123456` across all six
 * boxes. A text field would need a `maxLength`, an `inputMode` and a placeholder
 * to say the same thing less clearly.
 *
 * `type="number"` restricts entry to digits, so a letter never reaches
 * validation — and Mantine infers `inputMode="numeric"` from it, which is what
 * brings up a phone's number pad.
 *
 * `oneTimeCode` is Mantine's default and is left on deliberately: it sets
 * `autocomplete="one-time-code"` on every input, which is what lets iOS and
 * Android offer the code from an authenticator or the clipboard. It is the only
 * autofill hint that applies to a value with a thirty-second life, and it turns
 * six taps into one.
 *
 * ## Why it is shared
 *
 * Three surfaces ask for this value — the sign-in screen's revealed step,
 * enrolment, and disabling — and **the field name differs between them**:
 * `otpCode` at login, `code` at verify and disable. Centralising the control
 * means that split is a prop rather than three near-identical blocks that can
 * drift apart on everything except the name.
 *
 * ## The error is announced *and* written
 *
 * `error` sets `aria-invalid` on all six inputs, which is the part assistive
 * tech needs. What it does **visually** is recolour six boxes and nothing else —
 * colour-alone meaning, which `.claude/DESIGN.md` Layer 4 rules out. So the
 * message is also rendered as text directly beneath, and the two together cover
 * both readers.
 *
 * ## Why the form props are destructured rather than spread
 *
 * `getInputProps` returns `checked` and `defaultChecked` alongside the value
 * props — fields a checkbox needs and a `div`-rooted component does not accept.
 * Taking the four that apply is not a workaround; it is the component's real
 * interface. Mantine's form `onChange` accepts a bare value as readily as an
 * event, so a value-based control needs no adapter.
 *
 * ### Output contract
 *
 * It renders one control and its error. Every other state belongs to the form
 * around it: pending is the submit button's, and request-failed is the screen's
 * one alert slot.
 */
export function CodeField({ name, autoFocus, disabled }: CodeFieldProps) {
  const { form } = useFormInstance<Record<string, unknown>>();
  const { value, onChange, onBlur, onFocus, error } = form.getInputProps(name);
  const message = typeof error === "string" ? error : undefined;

  return (
    <Stack gap={4}>
      <Text component="label" fw={500} size="sm">
        Authenticator code
      </Text>

      <PinInput
        ariaLabel="Authenticator code"
        autoFocus={autoFocus}
        disabled={disabled}
        error={Boolean(error)}
        length={CODE_LENGTH}
        onBlur={onBlur}
        onChange={onChange}
        onFocus={onFocus}
        type="number"
        value={typeof value === "string" ? value : ""}
      />

      {message ? (
        <Text c="red" size="xs">
          {message}
        </Text>
      ) : null}
    </Stack>
  );
}
