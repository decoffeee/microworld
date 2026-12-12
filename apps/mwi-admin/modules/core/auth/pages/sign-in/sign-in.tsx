"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";

import { APP_GREETING, SIGN_IN_HEADING } from "../../auth.constants";
import { isMfaRequired, signInRefusalFor, useSignIn } from "../../auth.hooks";
import { signInSchema } from "../../auth.schema";
import {
  forgetRememberedUsername,
  writeRememberedUsername,
} from "../../auth.storage";
import type { SignInValues } from "../../auth.types";
import { AuthFrame, LegalNote, SignInFields } from "../../components";

const EMPTY: SignInValues = {
  username: "",
  password: "",
  otpCode: "",
  backupCode: "",
};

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
 * One note: what signing in commits you to.
 *
 * It used to carry the demo credentials too, because the door had known keys
 * while sign-in was fixture-backed. **The Phase 10 cutover deleted that block
 * in the same commit that deleted `auth.fixtures.ts`** — a posted credential
 * outliving the fixture that made it work is the failure that guard existed
 * for, and the accounts it named do not exist on the real backend. Do not
 * reintroduce it: a real console does not print passwords on its door.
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
        footer={<LegalNote />}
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
              // reveal the field, say nothing, and let them finish. `ok: true`
              // because `FormWrapper` toasts "Something went wrong." on any
              // `ok: false` — and the form keeps its values either way.
              if (isMfaRequired(error)) {
                setMfaRequired(true);
                return { ok: true };
              }

              const message = signInRefusalFor(error);
              setRefusal(message);
              return { ok: false, reported: true };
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
