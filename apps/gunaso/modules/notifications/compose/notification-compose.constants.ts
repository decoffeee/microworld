import type { StatusToneMap } from "@peppermint/admin";

import type {
  NotificationComposeFormValues,
  NotificationPurpose,
  NotificationStatus,
} from "./notification-compose.types";

/**
 * The notification vocabulary, written once — see the registry module's
 * `registry.constants.ts` for why this lives apart from the components
 * (DESIGN.md §1.8: a status never wears two colours or two names in two places).
 */

export const PURPOSE_LABELS: Record<NotificationPurpose, string> = {
  registration_confirmation: "Registration confirmation",
  response_published: "Public response available",
  forwarded_notice: "Forwarded to a responsible body",
  resolution_notice: "Resolution notice",
};

export const PURPOSE_OPTIONS = Object.entries(PURPOSE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

/**
 * Shown beside the Channel field, always — there is no gateway in this release
 * (see the module's `docs/AI.md`), and the SMS option must say so rather than
 * simply being absent from the list.
 */
export const SMS_UNAVAILABLE_REASON = "SMS is not available in this release.";

export const STATUS_TONES = {
  draft: { label: "Draft", color: "gray", description: "Not yet queued." },
  queued: {
    label: "Queued for delivery",
    color: "gray",
    description: "A scheduled worker sends queued messages.",
  },
  sending: {
    label: "Sending",
    color: "brand",
    description: "An attempt is in flight right now.",
  },
  sent: {
    label: "Sent",
    color: "teal",
    description:
      "A mail server accepted it. Not confirmation it was opened, read, or acted on — nothing here can tell you that.",
  },
  temporary_failure: {
    label: "Temporary failure",
    color: "yellow",
    description: "The worker will try again with an increasing gap.",
  },
  permanent_failure: {
    label: "Permanent failure",
    color: "red",
    description: "No further attempt will be made without a decision.",
  },
  cancelled: {
    label: "Cancelled",
    color: "gray",
    description: "Withdrawn before sending started.",
  },
  archived: {
    label: "Archived",
    color: "dark",
    description: "Settled and kept for the record.",
  },
} satisfies StatusToneMap<NotificationStatus>;

/**
 * Statuses that stop `usePollingInterval` dead. A record in any other state may
 * still move on its own — these four never will (see `.types.ts` →
 * `NotificationStatus`).
 */
export const TERMINAL_STATUSES: NotificationStatus[] = [
  "sent",
  "permanent_failure",
  "cancelled",
  "archived",
];

export function isTerminalStatus(status: NotificationStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/**
 * The set every template variable is drawn from, alongside the label the
 * generated field wears. Adding a variable a template can reference means
 * adding it here **and** teaching `resolveVariableValue` (in
 * `notification-compose.utils.ts`) how to fill it — the generated-field
 * mechanism itself needs no change.
 */
export const VARIABLE_LABELS: Record<string, string> = {
  complaintPublicId: "Complaint public ID",
  publicStatus: "Public status",
  complainantName: "Complainant name",
  occurrenceDate: "Occurred on",
  destinationBodyName: "Forwarded to",
  resolutionSummary: "Resolution summary",
};

/** A blank compose form — no purpose picked, nothing queued. */
export const EMPTY_COMPOSE_FORM: NotificationComposeFormValues = {
  purpose: "",
  occurrenceId: "",
  recipients: [],
  variables: {},
};
