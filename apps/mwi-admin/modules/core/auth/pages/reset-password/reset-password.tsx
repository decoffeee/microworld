"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import {
  FormWrapper,
  ModuleErrorBoundary,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Anchor,
  Button,
  Center,
  List,
  Loader,
  PasswordInput,
  Stack,
  Text,
} from "@peppermint/ui";

import { fieldMessages } from "@/lib/types";

import {
  authErrorCode,
  authErrorDetails,
  SIGN_IN_PATH,
} from "../../auth.constants";
import {
  resetConfirmRefusalFor,
  useConfirmPasswordReset,
} from "../../auth.hooks";
import { resetPasswordSchema } from "../../auth.schema";
import type { ResetPasswordValues } from "../../auth.types";
import { AuthFrame, RefusalAlert } from "../../components";
import type { ResetFieldsProps } from "./reset-password.types";
import {
  clearTokenFromUrl,
  readResetToken,
  readResetTokenOnServer,
  subscribeToNothing,
} from "./reset-password.utils";

const EMPTY: ResetPasswordValues = { new_password: "", confirm_password: "" };

/**
 * `/reset-password#token=…` — where a reset email lands (`authenticate` 1.6.0).
 *
 * Public: outside both gates, no chrome. The token is in the **fragment**, so
 * it never reaches a server log; the page reads it once, clears it from the
 * address bar, and sends no referrer (`next.config.ts`). **Opening the link
 * changes nothing** — the POST is behind the button.
 *
 * ### Output contract
 *
 * Loading: the token is not read until the client renders. No token: a
 * sentence and the way back. Refused: `AUTH_TOKEN_INVALID` → "ask for a new
 * one"; `AUTH_PASSWORD_WEAK` → the server's messages, verbatim, on the field.
 * Success: every device is signed out, so the only next step is signing in —
 * with the authenticator or a backup code as well.
 */
export function ModuleResetPassword() {
  const token = useSyncExternalStore(
    subscribeToNothing,
    readResetToken,
    readResetTokenOnServer,
  );
  const confirm = useConfirmPasswordReset();
  const [refusal, setRefusal] = useState<string>();
  const [strengthErrors, setStrengthErrors] = useState<string[]>();

  useEffect(() => {
    clearTokenFromUrl();
  }, []);

  return (
    <ModuleErrorBoundary moduleName="Password reset">
      <AuthFrame
        description="Choose a new password for your staff account."
        title="Reset your password"
      >
        {token === undefined ? (
          <Center mih={160}>
            <Loader size="sm" type="dots" />
          </Center>
        ) : token === null ? (
          <Stack gap="sm">
            <Text size="sm">
              This page needs the link from your reset email. Open the link
              again, or ask for a new one.
            </Text>
            <BackToSignIn />
          </Stack>
        ) : confirm.isSuccess ? (
          <Stack gap="sm">
            <Text size="sm">
              Your password is changed and every device was signed out. Sign in
              with the new password and your authenticator or a backup code.
            </Text>
            <Button component={Link} href={SIGN_IN_PATH}>
              Sign in
            </Button>
          </Stack>
        ) : (
          <FormWrapper<ResetPasswordValues>
            formClearOnSuccess={false}
            initial={EMPTY}
            validation={[resetPasswordSchema]}
            finalSubmitFn={async (values) => {
              setRefusal(undefined);
              setStrengthErrors(undefined);
              try {
                await confirm.mutateAsync({
                  token,
                  newPassword: values.new_password,
                });
                return { ok: true };
              } catch (error) {
                if (authErrorCode(error) === "AUTH_PASSWORD_WEAK") {
                  setStrengthErrors(
                    fieldMessages(authErrorDetails(error), "new_password"),
                  );
                  return { ok: false, reported: true };
                }
                setRefusal(resetConfirmRefusalFor(error) ?? undefined);
                return { ok: false, reported: true };
              }
            }}
          >
            <ResetFields refusal={refusal} strengthErrors={strengthErrors} />
          </FormWrapper>
        )}
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

function ResetFields({ refusal, strengthErrors }: ResetFieldsProps) {
  const { form } = useFormInstance<ResetPasswordValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <PasswordInput
        autoComplete="new-password"
        autoFocus
        description="At least 12 characters, and not a common password."
        label="New password"
        {...form.getInputProps("new_password")}
      />
      {strengthErrors?.length ? (
        <List c="red" size="xs" spacing={2}>
          {strengthErrors.map((message) => (
            <List.Item key={message}>{message}</List.Item>
          ))}
        </List>
      ) : null}
      <PasswordInput
        autoComplete="new-password"
        label="Type it again"
        onKeyDown={(event) => {
          if (event.key === "Enter") handleSubmit();
        }}
        {...form.getInputProps("confirm_password")}
      />
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        Set the new password
      </Button>
      <RefusalAlert message={refusal} />
      <BackToSignIn />
    </Stack>
  );
}

function BackToSignIn() {
  return (
    <Anchor component={Link} href={SIGN_IN_PATH} size="xs">
      Back to sign in
    </Anchor>
  );
}
