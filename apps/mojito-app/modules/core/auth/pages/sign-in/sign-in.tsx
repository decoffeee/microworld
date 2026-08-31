"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Code, Stack, Text } from "@peppermint/ui";

import {
  APP_SUBTITLE,
  AUTH_PROVIDERS,
  PROVIDER_REFUSAL,
  SIGN_IN_REFUSAL,
} from "../../auth.constants";
import { DEMO_PASSWORD, DEMO_USERNAME } from "../../auth.fixtures";
import { useSignIn, useSignInWithProvider } from "../../auth.hooks";
import { signInSchema } from "../../auth.schema";
import type { AuthProvider, SignInValues } from "../../auth.types";
import { AuthFrame, LegalNote, SignInFields } from "../../components";

const EMPTY: SignInValues = { username: "", password: "" };

/**
 * Sign in.
 *
 * **The question:** are you who you say you are?
 *
 * Two ways to answer it — a provider, or a username and password — one refusal
 * line, and a way back for somebody who cannot do either. Nothing else, because
 * nothing else is a thing a signed-out person can do here: no registration, no
 * locale switch, no "remember me" the session store could not honour.
 *
 * ## The single refusal sentence
 *
 * A wrong password, an unknown username, and a disabled account all produce the
 * same words. Distinguishing them turns the form into an oracle that enumerates
 * real accounts without a single successful sign-in. `SIGN_IN_REFUSAL` carries
 * the recovery path for the genuine person who is caught by that — which is now
 * a real link, not just an instruction to find an administrator.
 *
 * The provider path collapses the same way into `PROVIDER_REFUSAL`, and lands in
 * the same alert. Two error areas on a form with two fields would make the
 * reader work out which one is talking to them.
 *
 * ## The footer
 *
 * Two notes, in risk order: what signing in commits you to, then the demo
 * credential. Sign-in is fixture-backed while there is no API, so the door has
 * exactly one key and the footer posts it. Delete **only the credential note**
 * in the same commit that deletes `auth.fixtures.ts` — a posted credential
 * outliving the fixture is the failure mode worth guarding against. The legal
 * note stays.
 *
 * ### Output contract
 *
 * Loading is the pressed control's own pending state — the submit button, or the
 * one provider button that was pressed, never both. Request-failed is the inline
 * alert, and its retry is the form itself, still filled. Empty / no-results /
 * permission-denied / read-only / archived / conflicting-edits are N/A: this page
 * reads nothing and owns one record that does not exist yet.
 */
export function ModuleSignIn() {
  const signIn = useSignIn();
  const providerSignIn = useSignInWithProvider();

  // Held locally rather than read off the mutation, because `error` survives
  // into the next attempt and would leave a stale refusal above a form the
  // person has already corrected. One slot for both paths — see the docblock.
  const [refusal, setRefusal] = useState<string>();

  const handleProviderSelect = (provider: AuthProvider) => {
    setRefusal(undefined);
    providerSignIn.mutate(provider, {
      // The thrown error carries the provider's own reason — which account is
      // linked, which consent was denied. It is dropped here on purpose.
      onError: () => setRefusal(PROVIDER_REFUSAL),
    });
  };

  return (
    <ModuleErrorBoundary moduleName="Sign in">
      <AuthFrame
        description={APP_SUBTITLE}
        footer={
          <Stack gap="xs">
            <LegalNote />

            <Text inherit>
              No backend yet — sign in with <Code>{DEMO_USERNAME}</Code> /{" "}
              <Code>{DEMO_PASSWORD}</Code>.
            </Text>
          </Stack>
        }
        // The shell sets the product name as the heading's second line, so the
        // heading reads as one sentence across the break: "Sign in to · Mojito".
        title="Sign in to"
      >
        <FormWrapper<SignInValues>
          formClearOnSuccess={false}
          initial={EMPTY}
          validation={[signInSchema]}
          finalSubmitFn={async (values) => {
            setRefusal(undefined);
            try {
              await signIn.mutateAsync(values);
              return { ok: true };
            } catch {
              // The thrown error carries the real reason. It is deliberately
              // dropped here and replaced with the one sentence.
              setRefusal(SIGN_IN_REFUSAL);
              return { ok: false, message: SIGN_IN_REFUSAL };
            }
          }}
        >
          <SignInFields
            onProviderSelect={handleProviderSelect}
            pendingProvider={
              providerSignIn.isPending ? providerSignIn.variables : undefined
            }
            providers={AUTH_PROVIDERS}
            refusal={refusal}
          />
        </FormWrapper>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleSignIn;
