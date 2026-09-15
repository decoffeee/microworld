"use client";

import { useEffect } from "react";

import {
  FormWrapper,
  ModuleErrorBoundary,
  useFormControls,
} from "@peppermint/admin";
import { Button, Center, Loader, Stack, Text } from "@peppermint/ui";

import { MFA_ENROLL_HEADING, MFA_ENROLL_LEAD } from "../../auth.constants";
import { useMfaEnroll, useMfaVerify, useSessionUser } from "../../auth.hooks";
import { mfaCodeSchema } from "../../auth.schema";
import type { MfaCodeValues } from "../../auth.types";
import { AuthFrame, CodeField, MfaEnrolPanel } from "../../components";

const EMPTY: MfaCodeValues = { code: "" };

/**
 * The forced MFA enrolment.
 *
 * **The question:** how do we prove it is you next time?
 *
 * Reached only by the gate, which sends anyone whose `mfa_enrollment_required`
 * is `true` here. §7: that flag is set *"for a superadmin who has not yet
 * enrolled"* — MFA is **mandatory** for the owner's tier and `disable` is
 * refused for it.
 *
 * ## It enrols on mount, and that is a deliberate `useEffect`
 *
 * `POST /auth/mfa/enroll/` has to fire before anything can be shown — the secret
 * *is* the page. So the mutation runs once on mount rather than behind a "start
 * setup" button, because that button would be a click in front of a screen the
 * gate already forced the person onto, answering a question they have no choice
 * about.
 *
 * It is a **mutation**, not a query, for a reason that matters here: the call
 * creates a pending TOTP device and **invalidates any previous pending one**. A
 * `useQuery` would re-fetch on a remount or a window focus and silently
 * generate a second secret while the first QR was still on screen — so the
 * person would scan a secret the server had already thrown away.
 *
 * The `enroll.isIdle` guard is what makes it once.
 *
 * ## Success stays in the app
 *
 * §7: `verify` *"does **NOT** revoke the current session (unlike
 * `disable`/`password change`) — the access token you enrolled with stays
 * valid."* So this gate, unlike the password one, lands the operator **in** the
 * app. `useMfaVerify` re-reads `me` so the cleared flag is in the store before
 * the gate re-evaluates, and the gate then lets them through.
 *
 * That asymmetry is the whole reason the contract asks for password-change
 * first: it revokes, so it has to come before the thing that does not.
 *
 * ### Output contract
 *
 * Loading is the enrol call's — a centred `Loader`, because there is genuinely
 * nothing to skeleton: the page has no shape until the secret arrives.
 * Request-failed offers a retry, since a failed enrolment is recoverable by
 * asking again. Empty and no-results are N/A. Permission-denied is N/A: the gate
 * only routes here for an account that needs it.
 */
export function ModuleMfaEnroll() {
  const user = useSessionUser();
  const enroll = useMfaEnroll();
  const verify = useMfaVerify();

  useEffect(() => {
    if (enroll.isIdle) enroll.mutate();
    // Once, on mount. Re-running would generate a second secret and invalidate
    // the one on screen — see the docblock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ModuleErrorBoundary moduleName="Two-factor setup">
      <AuthFrame description={MFA_ENROLL_LEAD} title={MFA_ENROLL_HEADING}>
        {enroll.isPending || enroll.isIdle ? (
          <Center mih={220}>
            <Loader size="sm" type="dots" />
          </Center>
        ) : enroll.isError || !enroll.data ? (
          <Stack align="flex-start" gap="sm">
            <Text size="sm">
              Two-factor setup could not be started. Nothing has changed on the
              account.
            </Text>
            {/* A retry, because this failure is genuinely recoverable — and
                because the alternative on a blocking gate is an operator with
                no way forward at all. */}
            <Button
              loading={enroll.isPending}
              onClick={() => enroll.mutate()}
              variant="default"
            >
              Try again
            </Button>
          </Stack>
        ) : (
          <Stack gap="lg">
            <MfaEnrolPanel
              enrollment={enroll.data}
              isSuperadmin={user?.authority_type === "superadmin"}
            />

            <FormWrapper<MfaCodeValues>
              formClearOnSuccess={false}
              initial={EMPTY}
              validation={[mfaCodeSchema]}
              finalSubmitFn={async (values) => {
                try {
                  await verify.mutateAsync(values.code);
                  // No navigation: the session survives, so the gate above sees
                  // the cleared flag and lets them through on its next pass.
                  return { ok: true };
                } catch {
                  // `useMfaVerify` already notified with the right sentence for
                  // the code — including the replay-protection note, which is
                  // the part nobody guesses.
                  return { ok: false };
                }
              }}
            >
              <MfaEnrollFields />
            </FormWrapper>
          </Stack>
        )}
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

/**
 * The code field and its submit.
 *
 * Separate from the page because `useFormInstance` throws in the component that
 * renders `FormWrapper` — the form context only exists below it.
 */
function MfaEnrollFields() {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <Text size="sm">Enter the six digits your authenticator shows now.</Text>

      <CodeField autoFocus disabled={isLoading} name="code" />

      <Button
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size="md"
        type="button"
      >
        Turn on two-factor sign-in
      </Button>
    </Stack>
  );
}

export default ModuleMfaEnroll;
