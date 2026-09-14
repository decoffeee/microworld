"use client";

import Link from "next/link";
import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Anchor, Group, Stack } from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { RESET_REQUEST_FAILURE, SIGN_IN_PATH } from "../../auth.constants";
import { useRequestPasswordReset } from "../../auth.hooks";
import { forgotPasswordSchema } from "../../auth.schema";
import type { ForgotPasswordValues } from "../../auth.types";
import {
  AuthFrame,
  ForgotPasswordFields,
  ResetAcknowledgement,
} from "../../components";

const EMPTY: ForgotPasswordValues = { username: "" };

/**
 * Forgot password.
 *
 * **The question:** how do I get back in?
 *
 * One field, and then one of two answers. It is the same 40/60 door as sign-in,
 * with the same mark and the same panel, because a person arriving here has just
 * been refused and the page changing shape underneath them would read as having
 * gone somewhere wrong.
 *
 * ## Two states, one screen
 *
 * The form is replaced by the acknowledgement rather than joined by it. Leaving
 * a filled form under a "sent" message invites a second send from somebody who
 * is not sure the first one worked — and there is no feedback here that could
 * tell them, because the answer is deliberately the same either way.
 *
 * The way back out of that is `onSendAgain`, which restores the form **with the
 * username still in it**. `FormWrapper` reads `initial` once at mount, so the
 * submitted values are held here and handed back on the remount; without that,
 * the recovery path would ask someone to retype the thing they are being given a
 * second chance at.
 *
 * ## What is not on this page
 *
 * No legal note. Sign-in is the act of acceptance; a reset request is not, and a
 * terms notice under a button that does not accept them is noise.
 *
 * No account-exists check, ever — see `ResetAcknowledgement`.
 *
 * ### Output contract
 *
 * Loading is the button's own pending state. Request-failed is the inline alert,
 * and its retry is the button with the username still in the field — and it
 * fires **only** for a request that never reached the server, because an unknown
 * username is answered like a real one. Empty / no-results / permission-denied /
 * read-only / archived / conflicting-edits are N/A: this page reads nothing and
 * owns no record.
 */
export function ModuleForgotPassword() {
  const requestReset = useRequestPasswordReset();

  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string>();
  // What was typed, kept for the remount behind "Send it again".
  const [submitted, setSubmitted] = useState<ForgotPasswordValues>(EMPTY);

  const handleSendAgain = () => {
    setFailure(undefined);
    setSent(false);
  };

  return (
    <ModuleErrorBoundary moduleName="Reset password">
      <AuthFrame
        description={
          sent
            ? undefined
            : "Enter your username and we will send a reset link to the email address on your account."
        }
        // Both headings complete with the product name on the shell's second
        // line: "Reset your password for · Microworld", then "Check your email for ·
        // Microworld" — which is literally what to look for.
        title={sent ? "Check your email for" : "Reset your password for"}
      >
        <Stack gap="lg">
          {sent ? (
            <ResetAcknowledgement onSendAgain={handleSendAgain} />
          ) : (
            <FormWrapper<ForgotPasswordValues>
              formClearOnSuccess={false}
              initial={submitted}
              validation={[forgotPasswordSchema]}
              finalSubmitFn={async (values) => {
                setFailure(undefined);
                try {
                  await requestReset.mutateAsync(values);
                  setSubmitted(values);
                  setSent(true);
                  return { ok: true };
                } catch {
                  // The only failure that reaches here is a request that never
                  // landed. An unknown username resolves — see auth.api.ts.
                  setFailure(RESET_REQUEST_FAILURE);
                  return { ok: false, message: RESET_REQUEST_FAILURE };
                }
              }}
            >
              <ForgotPasswordFields failure={failure} />
            </FormWrapper>
          )}

          {/* Present in both states, in the same place. This is the exit, and an
              exit that moves between two states of one screen is one a person
              has to look for twice. */}
          <Group gap="xs" justify="flex-start">
            <Anchor component={Link} href={SIGN_IN_PATH} size="xs">
              <Group component="span" gap={4} wrap="nowrap">
                <ArrowLeftIcon aria-hidden size={12} />
                Back to sign in
              </Group>
            </Anchor>
          </Group>
        </Stack>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleForgotPassword;
