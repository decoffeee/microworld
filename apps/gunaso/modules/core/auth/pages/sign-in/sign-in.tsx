"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";

import { PORTAL_SUBTITLE, SIGN_IN_REFUSAL } from "../../auth.constants";
import { useSignIn } from "../../auth.hooks";
import { signInSchema } from "../../auth.schema";
import type { SignInValues } from "../../auth.types";
import { AuthFrame, SignInFields } from "../../components";

const EMPTY: SignInValues = { username: "", password: "" };

/**
 * Sign in.
 *
 * **The question:** are you who you say you are?
 *
 * One card, two fields, one button. There is nothing else on this page because
 * there is nothing else an unauthenticated person can do here — no
 * registration, no reset, no locale switch.
 *
 * ## The single refusal sentence
 *
 * Five distinct causes — wrong password, unknown username, an account still
 * provisioned, one locked, one disabled — all produce the same words. The
 * backend knows which; this screen must not say. Distinguishing them turns the
 * form into an oracle that enumerates real accounts and their lock state
 * without a single successful sign-in.
 *
 * The cost lands on a genuine operator whose account was disabled this morning
 * and who cannot tell that from a typo. `SIGN_IN_REFUSAL` carries the recovery
 * path — contact an administrator — for exactly that person.
 *
 * ## Where it lands
 *
 * `useSignIn` routes on `mustChangePassword`, not this component. That branch
 * belongs at the one place a session begins, because **nothing on the server
 * forces the renewal — the portal does.**
 *
 * ### Output contract
 *
 * Loading is the button's own pending state. Request-failed is the inline alert,
 * and its retry is the form itself, still filled. Empty / no-results /
 * permission-denied / read-only / archived / conflicting-edits are N/A: this
 * page reads nothing and owns one record that does not exist yet.
 */
export function ModuleSignIn() {
  const signIn = useSignIn();
  // Held locally rather than read off the mutation, because `error` survives
  // into the next attempt and would leave a stale refusal above a form the
  // operator has already corrected.
  const [refusal, setRefusal] = useState<string>();

  return (
    <ModuleErrorBoundary moduleName="Sign in">
      <AuthFrame
        description={PORTAL_SUBTITLE}
        footer="Signing in on a sixth device silently ends your oldest session."
        // The shell sets the product name as the heading's second line, so the
        // heading reads as one sentence across the break: "Sign in to · Gunaso".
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
              // The thrown error carries the server's real reason. It is
              // deliberately dropped here and replaced with the one sentence.
              setRefusal(SIGN_IN_REFUSAL);
              return { ok: false, message: SIGN_IN_REFUSAL };
            }
          }}
        >
          <SignInFields refusal={refusal} />
        </FormWrapper>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleSignIn;
