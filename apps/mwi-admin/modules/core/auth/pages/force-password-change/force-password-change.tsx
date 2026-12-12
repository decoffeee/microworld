"use client";

import { useState } from "react";

import { FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Alert, Text } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { fieldMessages } from "@/lib/types";

import {
  authErrorCode,
  authErrorDetails,
  FORCE_PASSWORD_HEADING,
  FORCE_PASSWORD_LEAD,
  FORCE_PASSWORD_NOTE,
} from "../../auth.constants";
import { useChangePassword } from "../../auth.hooks";
import { passwordChangeSchema } from "../../auth.schema";
import type { PasswordChangeValues } from "../../auth.types";
import { AuthFrame, PasswordChangeFields } from "../../components";

const EMPTY: PasswordChangeValues = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

/**
 * The forced password change.
 *
 * **The question:** this account is still using the password it was issued —
 * what should it be instead?
 *
 * Reached only by the gate, which sends anyone whose `must_change_password` is
 * `true` here before they can see a single screen. §7: the change is *"permitted
 * even while `must_change_password` is `true` — it is how the user clears it."*
 *
 * ## It is blocking, and the way out is success
 *
 * There is no Back, no skip, and no navigation off this page. That is the point
 * of a forced gate, and it is why the page renders on the pre-auth door rather
 * than inside the admin chrome: a rail full of links the person cannot follow
 * would be a lie about where they are.
 *
 * ## Success sends them back to the door, and the page says so first
 *
 * §7 again: a successful change **revokes every session, including this one**,
 * and clears the refresh cookie. So the operator finishes this form and lands on
 * sign-in — which, without warning, reads as a failure.
 *
 * `FORCE_PASSWORD_NOTE` is on screen *before* they submit, and
 * `useChangePassword`'s success notification survives the redirect to say it
 * again. Those two together are the difference between an expected bounce and a
 * confusing one.
 *
 * ## The weak-password path
 *
 * `AUTH_PASSWORD_WEAK` puts Django's validator messages in
 * `error.details.new_password`, and they are rendered **verbatim** under the
 * field. There is deliberately no client-side rule to pre-empt them: the
 * contract does not enumerate the rules, so any guess would reject passwords the
 * server accepts.
 *
 * ### Output contract
 *
 * Loading is the submit button's. Request-failed is the alert, plus the server's
 * list for a weak password, with the form's values retained. Read-only is N/A —
 * the whole page is the one thing that *is* editable. Every other state is N/A.
 */
export function ModuleForcePasswordChange() {
  const changePassword = useChangePassword();
  const [refusal, setRefusal] = useState<string>();
  const [strengthErrors, setStrengthErrors] = useState<string[]>();

  return (
    <ModuleErrorBoundary moduleName="Password change">
      <AuthFrame
        allowSignOut
        description={FORCE_PASSWORD_LEAD}
        footer={
          // An `Alert`, not a footnote: this is a consequence of the button, and
          // it has to be read before the button is pressed rather than
          // discovered after the redirect.
          <Alert
            color="ink"
            icon={<WarningIcon size={16} />}
            p="xs"
            radius="sm"
            variant="light"
          >
            <Text inherit>{FORCE_PASSWORD_NOTE}</Text>
          </Alert>
        }
        title={FORCE_PASSWORD_HEADING}
      >
        <FormWrapper<PasswordChangeValues>
          formClearOnSuccess={false}
          initial={EMPTY}
          validation={[passwordChangeSchema]}
          finalSubmitFn={async (values) => {
            setRefusal(undefined);
            setStrengthErrors(undefined);
            try {
              await changePassword.mutateAsync(values);
              // No navigation here: the hook clears the session and replaces
              // the route, because that is true of every caller of it.
              return { ok: true };
            } catch (error) {
              if (authErrorCode(error) === "AUTH_PASSWORD_WEAK") {
                setStrengthErrors(
                  fieldMessages(authErrorDetails(error), "new_password"),
                );
                return { ok: false, reported: true };
              }
              const message =
                authErrorCode(error) === "AUTH_PASSWORD_INCORRECT"
                  ? "That is not the password this account was issued with."
                  : "That password was not accepted.";
              setRefusal(message);
              return { ok: false, reported: true };
            }
          }}
        >
          <PasswordChangeFields
            refusal={refusal}
            strengthErrors={strengthErrors}
            submitLabel="Set my password"
          />
        </FormWrapper>
      </AuthFrame>
    </ModuleErrorBoundary>
  );
}

export default ModuleForcePasswordChange;
