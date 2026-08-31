"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Code, Text } from "@peppermint/ui";

import { APP_SUBTITLE, SIGN_IN_REFUSAL } from "../../auth.constants";
import { DEMO_PASSWORD, DEMO_USERNAME } from "../../auth.fixtures";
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
 * there is nothing else a signed-out person can do here — no registration, no
 * reset, no locale switch.
 *
 * ## The single refusal sentence
 *
 * A wrong password, an unknown username, and a disabled account all produce the
 * same words. Distinguishing them turns the form into an oracle that enumerates
 * real accounts without a single successful sign-in. `SIGN_IN_REFUSAL` carries
 * the recovery path for the genuine person who is caught by that.
 *
 * ## The footer
 *
 * Sign-in is fixture-backed while there is no API, so the door has exactly one
 * key and the footer posts it. Delete the footer in the same commit that
 * deletes `auth.fixtures.ts` — a posted credential outliving the fixture is the
 * failure mode worth guarding against.
 *
 * ### Output contract
 *
 * Loading is the button's own pending state. Request-failed is the inline
 * alert, and its retry is the form itself, still filled. Empty / no-results /
 * permission-denied / read-only / archived / conflicting-edits are N/A: this
 * page reads nothing and owns one record that does not exist yet.
 */
export function ModuleSignIn() {
  const signIn = useSignIn();
  // Held locally rather than read off the mutation, because `error` survives
  // into the next attempt and would leave a stale refusal above a form the
  // person has already corrected.
  const [refusal, setRefusal] = useState<string>();

  return (
    <ModuleErrorBoundary moduleName="Sign in">
      <AuthFrame
        description={APP_SUBTITLE}
        footer={
          <Text inherit>
            No backend yet — sign in with <Code>{DEMO_USERNAME}</Code> /{" "}
            <Code>{DEMO_PASSWORD}</Code>.
          </Text>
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
          <SignInFields refusal={refusal} />
        </FormWrapper>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleSignIn;
