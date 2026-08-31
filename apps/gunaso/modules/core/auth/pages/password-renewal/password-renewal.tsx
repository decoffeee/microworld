"use client";

import { useRouter } from "next/navigation";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Alert, Anchor, Stack } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { PASSWORD_CHANGE_CONSEQUENCE } from "../../auth.constants";
import { useChangePassword } from "../../auth.hooks";
import { passwordChangeSchema } from "../../auth.schema";
import type { PasswordChangeValues } from "../../auth.types";
import { AuthFrame, PasswordFields } from "../../components";

const EMPTY: PasswordChangeValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

/**
 * Forced password renewal.
 *
 * **The question:** what will your password be from now on?
 *
 * Reached only when the account carries `mustChangePassword` — an administrator
 * handed over a password and it has not been replaced yet.
 *
 * **Nothing on the server enforces this.** The API will happily serve every
 * endpoint to an account with the flag set; it is the portal that refuses to go
 * anywhere else. That is why the redirect lives in `useSignIn` rather than in a
 * guard here, and why this page keeps a way back to sign-in instead of trapping
 * someone who reached it by accident.
 *
 * No navigation chrome, for the same reason as sign-in: there is one thing to do.
 *
 * ### Output contract
 *
 * Loading is the button's pending state; request-failed arrives as a
 * notification from `useAppMutation` with the form still filled, which is the
 * retry. Empty / no-results / permission-denied / read-only / archived /
 * conflicting-edits are N/A — the page reads nothing.
 */
export function ModulePasswordRenewal() {
  const router = useRouter();
  const changePassword = useChangePassword(() => router.replace("/"));

  return (
    <ModuleErrorBoundary moduleName="Password renewal">
      <AuthFrame
        description="This account was given a password by an administrator. Choose your own before going on."
        title="Choose a new password"
      >
        <Stack gap="md">
          {/* Stated before the act, not after it. Someone signed in on a
              second device is about to lose that session and should know
              now — .claude/DESIGN.md Layer 5. */}
          <Alert color="yellow" icon={<InfoIcon size={16} />} variant="light">
            {PASSWORD_CHANGE_CONSEQUENCE}
          </Alert>

          <FormWrapper<PasswordChangeValues>
            initial={EMPTY}
            validation={[passwordChangeSchema]}
            finalSubmitFn={async (values) => {
              try {
                await changePassword.mutateAsync(values);
                return { ok: true };
              } catch (error) {
                return {
                  ok: false,
                  message:
                    error instanceof Error
                      ? error.message
                      : "Could not change the password.",
                };
              }
            }}
          >
            <PasswordFields submitLabel="Set it and continue" />
          </FormWrapper>

          <Anchor href="/sign-in" size="xs" ta="center">
            ← Back to sign in
          </Anchor>
        </Stack>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModulePasswordRenewal;
