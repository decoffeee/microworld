"use client";

import { Alert } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import type { RefusalAlertProps } from "./refusal-alert.types";

/**
 * What the door says when it will not open.
 *
 * ## It sits under the button, not above the form
 *
 * The conventional place for a form error is the top, and that is the right
 * place when the error arrives with the page. This one arrives *because
 * somebody pressed the button* — so their eye is already on the button, and the
 * answer appears where they are looking rather than somewhere they have to go
 * back up to find. On a form this short the whole thing is in view either way,
 * so the only thing the top position buys is a scroll on a phone.
 *
 * `role="alert"` means the position never decides whether it is announced;
 * assistive tech reads it on appearance wherever it is in the DOM.
 *
 * ## One line
 *
 * The sentence is short enough to set on a single line at this measure, and it
 * is kept that way deliberately: this is the one message on the page, arriving
 * at the moment somebody has just failed at something, and a paragraph is a
 * worse answer than a clause.
 *
 * The recovery path is not in the text any more because it is now on the screen
 * — the reset link sits directly above this. It was in the sentence back when
 * there was nothing else to point at.
 *
 * ## What it must never say
 *
 * Why. A wrong password, an unknown username, a disabled account, a dismissed
 * provider popup and an unlinked provider account all arrive here as the same
 * words. See `auth.constants.ts`.
 *
 * ### Output contract
 *
 * This *is* the request-failed state; its retry is the form behind it, still
 * filled. Every other state is N/A — it reads nothing and owns no record.
 */
export function RefusalAlert({ message }: RefusalAlertProps) {
  if (!message) return null;

  return (
    <Alert
      color="red"
      icon={<WarningIcon size={16} />}
      // Tighter than the default `md`: at full padding a single line of text
      // sits in a block deep enough to read as a section of the form rather
      // than as a reply to the button above it.
      p="xs"
      radius="sm"
      role="alert"
      styles={{ message: { fontSize: "var(--mantine-font-size-xs)" } }}
      variant="light"
    >
      {message}
    </Alert>
  );
}
