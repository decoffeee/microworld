import type { HandoffStatus } from "./handoff.types";

/**
 * The sender every handoff leaves from.
 *
 * One mailbox per deployment, set outside this app entirely. Rendered as a
 * fact on the preview screen — there has never been a field for it and there
 * will not be one.
 */
export const HANDOFF_SENDER = "gunaso@moha.gov.np";

/** The disclaimer every handoff body carries, so "sent" is never read as "actioned". */
export const HANDOFF_DISCLAIMER =
  "This message records a referral. It is not a claim that the matter has been read or acted upon.";

/** The 5-step strip on the preview screen. */
export const HANDOFF_STEPS = [
  { value: 1, label: "Draft" },
  { value: 2, label: "Mark ready" },
  { value: 3, label: "Preview" },
  { value: 4, label: "Confirm" },
  { value: 5, label: "Delivery" },
] as const;

export const MIN_HANDOFF_REASON_LENGTH = 10;

/** Copy for each status — used by the detail page's status region. */
export const HANDOFF_STATUS_LABELS: Record<HandoffStatus, string> = {
  ready: "Ready to preview",
  queued: "Queued for delivery",
  retrying: "Still retrying",
  gave_up: "Gave up",
  sent: "Sent",
  cancelled: "Cancelled",
  archived: "Archived",
};

/**
 * States nothing on this screen can move the record out of.
 *
 * `usePollingInterval` stops entirely here — see the detail page. A
 * `gave_up` record is terminal on purpose: only an administrator retries
 * (absent from this module, not disabled) or the operator cancels and drafts
 * again after fixing the directory.
 */
const TERMINAL_HANDOFF_STATUSES: ReadonlySet<HandoffStatus> = new Set([
  "sent",
  "gave_up",
  "cancelled",
  "archived",
]);

export function isTerminalHandoffStatus(status: HandoffStatus): boolean {
  return TERMINAL_HANDOFF_STATUSES.has(status);
}
