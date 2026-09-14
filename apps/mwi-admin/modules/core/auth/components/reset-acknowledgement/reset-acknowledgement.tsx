"use client";

import { Alert, Anchor, Stack } from "@peppermint/ui";
import { EnvelopeSimpleIcon } from "@peppermint/ui/icons";

import { RESET_ACKNOWLEDGEMENT } from "../../auth.constants";
import type { ResetAcknowledgementProps } from "./reset-acknowledgement.types";

/**
 * What a reset request is answered with — whatever the username was.
 *
 * ## This is not a success message
 *
 * It says the request was accepted, and it says nothing about whether the
 * account exists. That distinction is the entire security property of this
 * screen: a reset form that answers "no such account" is the cheapest
 * account-enumeration oracle there is, because unlike the sign-in form it needs
 * no password to operate. So the wording is careful — "if that account exists" —
 * and it is the same wording for a real username and a typo.
 *
 * It is `color="blue"`, not green. Green claims something happened *to you*;
 * this is an acknowledgement that something was sent somewhere, and the person
 * reading it has no way to confirm which. Calling that a success would be the
 * screen sounding more certain than it is (Truth over Aesthetics).
 *
 * ## The cost, and the way out
 *
 * The honest cost of the neutral answer is that a typo is indistinguishable from
 * a success, and the person waits for an email that was never going to arrive.
 * `onSendAgain` is what that costs us instead of costing them: one press puts
 * the form back with what they typed still in it (§1.10 — prevention is never
 * complete, so recovery is part of the design).
 *
 * ### Output contract
 *
 * Every state is N/A. It renders one constant and one control.
 */
export function ResetAcknowledgement({
  onSendAgain,
}: ResetAcknowledgementProps) {
  return (
    <Stack gap="sm">
      <Alert
        color="blue"
        icon={<EnvelopeSimpleIcon size={16} />}
        role="status"
        variant="light"
      >
        {RESET_ACKNOWLEDGEMENT}
      </Alert>

      {/* An `Anchor` as a button, not a `Button`: this is the quiet way back
          from a screen whose act is finished, and a second filled button under
          the message would read as a second thing to do. */}
      <Anchor component="button" onClick={onSendAgain} size="xs" type="button">
        Nothing arrived? Send it again
      </Anchor>
    </Stack>
  );
}
