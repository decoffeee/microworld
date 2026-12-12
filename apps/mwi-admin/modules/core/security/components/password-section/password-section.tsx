"use client";

import { useState } from "react";

import { FormWrapper } from "@peppermint/admin";
import { Alert, Stack, Text } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { fieldMessages } from "@/lib/types";
import {
  authErrorCode,
  authErrorDetails,
  passwordChangeSchema,
  useChangePassword,
} from "@/modules/core/auth";
import type { PasswordChangeValues } from "@/modules/core/auth";
import { PasswordChangeFields } from "@/modules/core/auth";

import { PASSWORD_REVOKES_NOTE } from "../../security.constants";

const EMPTY: PasswordChangeValues = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

/**
 * Change my own password, from inside the app.
 *
 * The same three fields and the same hook as the forced gate — deliberately.
 * There is one endpoint, one set of rules and one consequence, so there is one
 * field component (`PasswordChangeFields`) and one mutation. Two
 * implementations of the same form is how the two drift apart on the detail that
 * matters, which here is the redirect.
 *
 * ## The warning is not optional here
 *
 * On the forced gate, landing back at the door is at least *expected* — the
 * person was already being made to do something. Here they came voluntarily, to
 * a settings page, in the middle of a working day, and a successful save signs
 * them out **on every device** (§7). Without the note in front of it, the best
 * case is confusion and the likely case is a bug report.
 *
 * `useChangePassword` carries a success notification that survives the redirect,
 * so the sentence is said once before and once after.
 *
 * ### Output contract
 *
 * Loading is the submit button's own. Request-failed is the inline alert plus,
 * for `AUTH_PASSWORD_WEAK`, the server's verbatim list under the field — two
 * different granularities of the same failure, not the same message twice.
 * Pending-mutation is the button. Empty, no-results, permission-denied and
 * archived are N/A.
 */
export function PasswordSection() {
  const changePassword = useChangePassword();
  const [refusal, setRefusal] = useState<string>();
  const [strengthErrors, setStrengthErrors] = useState<string[]>();

  return (
    <Stack gap="sm">
      <Alert
        color="ink"
        icon={<WarningIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>{PASSWORD_REVOKES_NOTE}</Text>
      </Alert>

      <FormWrapper<PasswordChangeValues>
        formClearOnSuccess={false}
        initial={EMPTY}
        validation={[passwordChangeSchema]}
        finalSubmitFn={async (values) => {
          setRefusal(undefined);
          setStrengthErrors(undefined);
          try {
            await changePassword.mutateAsync(values);
            // The hook clears the session and replaces the route — every caller
            // of it needs that, so it belongs there and not here.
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
                ? "That is not your current password."
                : "That password was not accepted.";
            setRefusal(message);
            return { ok: false, reported: true };
          }
        }}
      >
        <PasswordFields refusal={refusal} strengthErrors={strengthErrors} />
      </FormWrapper>
    </Stack>
  );
}

/**
 * Re-exported from the auth module rather than rebuilt.
 *
 * A thin wrapper only because the submit label differs: the forced gate says
 * "Set my password" (it is the one thing on the page) and this one says "Change
 * password" (it is one section among four).
 */
function PasswordFields(props: {
  refusal?: string;
  strengthErrors?: string[];
}) {
  return <PasswordChangeFields {...props} submitLabel="Change password" />;
}
