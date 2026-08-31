import type { StatusToneMap } from "@peppermint/admin";

import type {
  NotificationPurpose,
  NotificationState,
} from "./notification-queue.types";

/**
 * The vocabulary the notification queue is written in.
 *
 * Kept out of the components for the same reason as the registry's — see
 * `registry.constants.ts` — so a label or a colour can only drift in one
 * place.
 */

/** Human labels for why a message was sent, in the order they were seen in UC-012. */
export const PURPOSE_LABELS: Record<NotificationPurpose, string> = {
  public_response_available: "Public response available",
  public_status_change: "Public status change",
  registration_acknowledgement: "Registration acknowledgement",
  tracking_instructions: "Tracking instructions",
};

/**
 * State tones for `statusColumn`.
 *
 * `sms_not_implemented` is red like `permanent_failure` — both are terminal
 * and both need attention-colour — but carries the exact sentence UC-012
 * requires rather than a generic "Failed", so the row cannot be mistaken for
 * a transient fault worth retrying. See `NotificationState` in
 * `notification-queue.types.ts` for why it is a state of its own.
 */
export const STATE_TONES = {
  queued: { label: "Queued", color: "gray" },
  sending: { label: "Sending", color: "blue" },
  sent: {
    label: "Sent",
    color: "teal",
    description: "Accepted by a mail server. Not a read receipt.",
  },
  retrying: { label: "Retrying", color: "orange" },
  permanent_failure: { label: "Permanent failure", color: "red" },
  sms_not_implemented: {
    label: "gave up — SMS is not implemented",
    color: "red",
    description:
      "There is no SMS gateway in this release. Every SMS request fails on its first attempt.",
  },
} satisfies StatusToneMap<NotificationState>;

/**
 * What the search box covers, as a phrase completing "Searches …". Narrower
 * than the registry's — this queue has no title to search, only the
 * complaint each request is about.
 */
export const SEARCH_SCOPE_LABEL = "the complaint ID only";

export const SEARCH_PLACEHOLDER = "GN-2083-…";

export const PAGE_LABEL = "Notifications";

/**
 * The header subtitle. Carries the rule UC-012 asks to be surfaced on the
 * page, not just in a note buried below the table: nothing here notifies
 * anyone by itself. That sentence is *why* "Send a notification" exists as a
 * primary action at all, rather than a queue the page fills on its own.
 */
export const PAGE_DESCRIPTION =
  "Messages this office has asked to send. Nothing here notifies anyone on its own — every row exists because a person requested it.";

/*
 * `MASKING_NOTE` and `SMS_GAP_NOTE` used to live here, rendered as two standing
 * alerts below the table. Both are gone — a banner that is true on every visit
 * stops being read by the third one, and two of them under a table pushed the
 * page's actual content up while explaining things the rows already say.
 *
 * Neither fact is lost, and neither may be re-hidden:
 *
 * - **Masking** is enforced in `notification-queue.utils.ts` and by the
 *   endpoint, which returns `to` pre-masked. The rule is in the code and in
 *   this module's `docs/AI.md`, not in a paragraph an operator dismisses.
 * - **The SMS gap** is on the row that has it. `sms_not_implemented` is its own
 *   `NotificationState`, distinct from `permanent_failure`, and the state cell
 *   says so per row — which is stronger than a page-wide banner, because it
 *   names *which* message will never send.
 *
 * If either needs restating on the page, put it where the fact is (a column
 * header, a cell, an empty state), not in a banner.
 */
