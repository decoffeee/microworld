"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Button, Modal, Stack, Text, TextInput } from "@peppermint/ui";

import {
  authErrorCode,
  NETWORK_REFUSAL,
  RATE_LIMIT_REFUSAL,
  RESET_REQUEST_SENT,
} from "../../auth.constants";
import { useRequestPasswordReset } from "../../auth.hooks";
import { forgotPasswordSchema } from "../../auth.schema";
import type { ForgotPasswordValues } from "../../auth.types";
import { RefusalAlert } from "../refusal-alert";
import type {
  ForgotFieldsProps,
  ForgotPasswordModalProps,
} from "./forgot-password-modal.types";

/**
 * "Forgot password?" — `POST auth/password/reset/` (public, 1.6.0).
 *
 * **One answer for everything that reached the server** (`RESET_REQUEST_SENT`).
 * The endpoint always returns the same 202, and this screen must not suggest
 * whether the account exists or can reset by email. Only a rate limit and a
 * network failure are told apart, because neither says anything about the
 * account.
 */
export function ForgotPasswordModal({
  opened,
  onClose,
  initialIdentifier = "",
}: ForgotPasswordModalProps) {
  const request = useRequestPasswordReset();
  const [sent, setSent] = useState(false);
  const [refusal, setRefusal] = useState<string>();

  const close = () => {
    setSent(false);
    setRefusal(undefined);
    request.reset();
    onClose();
  };

  return (
    <Modal onClose={close} opened={opened} title="Reset your password">
      <Stack gap="md" p="md">
        {sent ? (
          <>
            <Text size="sm">{RESET_REQUEST_SENT}</Text>
            <Text c="dimmed" size="xs">
              The link works for 30 minutes. Signing in afterwards still needs
              your authenticator or a backup code.
            </Text>
            <Button onClick={close}>Back to sign in</Button>
          </>
        ) : (
          <FormWrapper<ForgotPasswordValues>
            formClearOnSuccess={false}
            initial={{ identifier: initialIdentifier }}
            validation={[forgotPasswordSchema]}
            finalSubmitFn={async (values) => {
              setRefusal(undefined);
              try {
                await request.mutateAsync(values.identifier.trim());
                setSent(true);
                return { ok: true };
              } catch (error) {
                const code = authErrorCode(error);
                if (code === "RATE_LIMIT_EXCEEDED") {
                  setRefusal(RATE_LIMIT_REFUSAL);
                } else if (code) {
                  // Anything else the server said is still "a link may be on
                  // its way" — never a hint about the account.
                  setSent(true);
                } else {
                  setRefusal(NETWORK_REFUSAL);
                }
                return { ok: false, reported: true };
              }
            }}
          >
            <ForgotFields refusal={refusal} />
          </FormWrapper>
        )}
      </Stack>
    </Modal>
  );
}

function ForgotFields({ refusal }: ForgotFieldsProps) {
  const { form } = useFormInstance<ForgotPasswordValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <Text size="sm">
        Enter your username or email. If the account has a verified email, a
        reset link goes to it.
      </Text>
      <TextInput
        autoComplete="username"
        autoFocus
        label="Username or email"
        onKeyDown={(event) => {
          if (event.key === "Enter") handleSubmit();
        }}
        {...form.getInputProps("identifier")}
      />
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        Send the link
      </Button>
      <RefusalAlert message={refusal} />
    </Stack>
  );
}
