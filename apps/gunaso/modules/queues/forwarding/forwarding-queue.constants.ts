import type { StatusToneMap } from "@peppermint/admin";

import type {
  ForwardingEventState,
  ForwardingQueueView,
} from "./forwarding-queue.types";

/**
 * The forwarding vocabulary, written once so the badge, the filter picker, and
 * the tab strip can never spell a state two ways (DESIGN.md §1.8).
 *
 * Three tones are load-bearing rather than decorative:
 *
 * - `retrying` is amber, not red — it is the automatic, usually-fine case.
 * - `gave_up` is the one red on this board: no further attempt happens without
 *   a decision (UC-011). It must never share a colour with `retrying`.
 * - `sent`'s `description` is the caveat every reader of that badge needs:
 *   a mail server accepted the message, which is **not** confirmation that the
 *   department opened, read, or acted on it. Nothing this system can observe
 *   says that, so nothing here may claim it.
 */
export const STATE_TONES = {
  queued: {
    label: "Queued",
    color: "gray",
    description: "Waiting for a worker to pick it up.",
  },
  sending: {
    label: "Sending",
    color: "brand",
    description: "An attempt is in flight right now.",
  },
  retrying: {
    label: "Retrying",
    color: "yellow",
    description:
      "Automatic, with increasing gaps between attempts. Usually nothing to do.",
  },
  gave_up: {
    label: "Gave up",
    color: "red",
    description: "No further attempt will be made without a decision.",
  },
  sent: {
    label: "Sent",
    color: "teal",
    description:
      "Accepted by the recipient's mail server. Not confirmation it was opened, read, or acted on — nothing here can tell you that.",
  },
  cancelled: {
    label: "Cancelled",
    color: "gray",
    description: "Withdrawn by an administrator. No attempt will resume it.",
  },
  archived: {
    label: "Archived",
    color: "dark",
    description: "Settled and kept for the record.",
  },
} satisfies StatusToneMap<ForwardingEventState>;

/**
 * The four tabs (UC-011), each a `view` sent to the server rather than a
 * client-side narrowing — see `forwarding-queue.types.ts`.
 *
 * `archived` groups two raw states: a handoff that ran its course, and one an
 * administrator cancelled outright (the corrected-directory, redraft path
 * described in `forwarding-queue.fixtures.ts`). Both are settled and neither
 * takes any further action, so they share one view rather than earning a fifth
 * tab — this is the one grouping decision this module makes on the operator's
 * behalf; see the module's `docs/AI.md`.
 */
export const VIEW_LABELS: Record<ForwardingQueueView, string> = {
  needs_attention: "Needs attention",
  in_flight: "In flight",
  recently_sent: "Recently sent",
  archived: "Archived",
};

export const VIEW_ORDER: ForwardingQueueView[] = [
  "needs_attention",
  "in_flight",
  "recently_sent",
  "archived",
];

export const SEARCH_SCOPE_LABEL =
  "the complaint ID, the complaint title, and the destination name";

export const SEARCH_PLACEHOLDER = "GN-2083-… or a destination name";
