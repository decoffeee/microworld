"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Code, Stack, Text } from "@peppermint/ui";

import { APP_GREETING, SIGN_IN_HEADING } from "../../auth.constants";
import { DEMO_OTP, DEMO_PASSWORD, DEMO_USERNAME } from "../../auth.fixtures";
import { isMfaRequired, signInRefusalFor, useSignIn } from "../../auth.hooks";
import { signInSchema } from "../../auth.schema";
import {
  forgetRememberedUsername,
  writeRememberedUsername,
} from "../../auth.storage";
import type { SignInValues } from "../../auth.types";
import { AuthFrame, LegalNote, SignInFields } from "../../components";

const EMPTY: SignInValues = { username: "", password: "", otpCode: "" };

/**
 * Sign in.
 *
 * **The question:** are you who you say you are?
 *
 * One way to answer it — the username and password the store issued you, plus an
 * authenticator code if the account has one — a single refusal line, and a
 * sentence naming who can help the person it cannot. Nothing else, because
 * nothing else is a thing a signed-out person can do here: accounts are created
 * by the owner, not by whoever reaches this page.
 *
 * There is no subheading. The heading is already two lines — a greeting and an
 * instruction — and a third line restating them is the kind of copy that gets
 * written because a slot exists.
 *
 * ## The single refusal sentence is a security property
 *
 * A wrong password, an unknown username, a blocked account and a lockout all
 * produce the *same words*, because the contract returns the same code for all
 * four (§7) and distinguishing them turns the form into an oracle that
 * enumerates real accounts without one successful sign-in.
 *
 * `signInRefusalFor` owns the whole table, including the two rejections that
 * *are* named — the device ceiling and a bad code — both of which only arise
 * **after the password was accepted**, so naming them reveals nothing.
 *
 * ## The MFA step
 *
 * `AUTH_MFA_REQUIRED` is not a failure. It sets `mfaRequired`, the code field
 * appears below the password with the credentials retained, and **no refusal is
 * shown** — nothing went wrong. The second submit sends the same values plus the
 * code, which is the one-call login §3 describes, arrived at in two presses.
 *
 * This is also why sign-in is the one mutation in the app that does not use
 * `useAppMutation`: it notifies on every rejection, and a red toast here would
 * tell the operator they made a mistake at the exact moment they did not. See
 * `useSignIn`.
 *
 * ## Remember me
 *
 * The checkbox keeps the **username**, not the session, and it is written only
 * after a sign-in succeeds — a username that was just refused is the one nobody
 * wants back in the field next time. `auth.storage.ts` has the reasoning; the
 * short version is that `authStore` holds no session across a reload on purpose,
 * and that decision outranks this checkbox.
 *
 * ## The footer
 *
 * Two notes, in risk order: what signing in commits you to, then the demo
 * credentials. Sign-in is fixture-backed until Phase 10, so the door has known
 * keys and the footer posts them. **Delete only the credential block** in the
 * same commit that deletes `auth.fixtures.ts` — a posted credential outliving
 * the fixture is the failure worth guarding against. The legal note stays.
 *
 * ### Output contract
 *
 * Loading is the submit button's own pending state. Request-failed is the inline
 * alert, and its retry is the form, still filled. Empty / no-results /
 * permission-denied / read-only / archived / conflicting-edits are N/A: this
 * page reads nothing and owns one record that does not exist yet.
 */
export function ModuleSignIn() {
  const signIn = useSignIn();

  // Held locally rather than read off the mutation, because `error` survives
  // into the next attempt and would leave a stale refusal above a form the
  // person has already corrected.
  const [refusal, setRefusal] = useState<string>();
  // Sticky once set: the account has MFA, and that does not stop being true
  // because a code was mistyped.
  const [mfaRequired, setMfaRequired] = useState(false);
  // Ticked here rather than in the fields, because the write happens on success
  // and success is a thing only this component sees.
  const [remember, setRemember] = useState(false);

  return (
    <ModuleErrorBoundary moduleName="Sign in">
      <AuthFrame
        footer={
          <Stack gap="xs">
            <LegalNote />

            <Text inherit>
              No backend yet — sign in with <Code>{DEMO_USERNAME}</Code> /{" "}
              <Code>{DEMO_PASSWORD}</Code>. Try <Code>newbie</Code> for the
              forced password change, <Code>owner</Code> for two-factor (code{" "}
              <Code>{DEMO_OTP}</Code>), or <Code>crowded</Code> for the device
              limit.
            </Text>
          </Stack>
        }
        // Two lines: the greeting, then a sentence the shell completes with the
        // product name inline — "Welcome back." / "Sign in to Microworld".
        // Passing a lead is what moves the name off its own line.
        lead={APP_GREETING}
        title={SIGN_IN_HEADING}
      >
        <FormWrapper<SignInValues>
          formClearOnSuccess={false}
          initial={EMPTY}
          validation={[signInSchema]}
          finalSubmitFn={async (values) => {
            setRefusal(undefined);
            try {
              await signIn.mutateAsync(values);
              // Only now. A username that was just refused is the one nobody
              // wants back in the field next time.
              if (remember) writeRememberedUsername(values.username);
              else forgetRememberedUsername();
              return { ok: true };
            } catch (error) {
              // `AUTH_MFA_REQUIRED` arrives here as a rejection and is not one:
              // reveal the field, say nothing, and let them finish.
              if (isMfaRequired(error)) {
                setMfaRequired(true);
                return { ok: false };
              }

              const message = signInRefusalFor(error);
              setRefusal(message);
              return { ok: false, message };
            }
          }}
        >
          <SignInFields
            mfaRequired={mfaRequired}
            onRememberChange={setRemember}
            refusal={refusal}
            remember={remember}
          />
        </FormWrapper>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleSignIn;
