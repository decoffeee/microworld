import type { StatusToneMap } from "@peppermint/admin";

import type { ComplaintStatus } from "@/modules/core/registry";

export interface ComplaintStatusChipProps {
  status: ComplaintStatus;
  size?: "xs" | "sm" | "md";
}

/**
 * The complaint lifecycle's presentation, in one place for the whole app.
 *
 * Eleven states, nine tones. The colours are not decorative — they encode the
 * three groups an operator actually distinguishes at a glance:
 *
 * - **grey** — nothing is happening yet or ever again (`draft`, `closed`)
 * - **blue / indigo / cyan** — live work, moving forward
 * - **orange / red** — waiting on someone outside this office, or failed
 * - **teal** — done
 *
 * The description is not flavour text. Three of these statuses are routinely
 * misread — `forwarded` sounds like "handled", `awaiting_manual_update` sounds
 * like a system job, `reopened` sounds like an error — so each carries the
 * sentence that corrects it.
 */
export const COMPLAINT_TONES: StatusToneMap<ComplaintStatus> = {
  draft: {
    label: "Draft",
    color: "gray",
    description: "Not registered. No public ID has been minted.",
  },
  registered: {
    label: "Registered",
    color: "blue",
    description: "Recorded and awaiting classification.",
  },
  under_classification: {
    label: "Under classification",
    color: "indigo",
    description: "Classified at least once; the record may still be revised.",
  },
  ready_to_forward: {
    label: "Ready to forward",
    color: "cyan",
    description:
      "A handoff is drafted and marked ready. Set by forwarding, not by hand.",
  },
  forwarded: {
    label: "Forwarded",
    color: "cyan",
    description:
      "A mail server accepted the referral. Not that the department read or acted on it.",
  },
  forwarding_failed: {
    label: "Forwarding failed",
    color: "red",
    description: "Delivery did not succeed. Set by forwarding, not by hand.",
  },
  awaiting_manual_update: {
    label: "Awaiting update",
    color: "orange",
    description: "Waiting on a person outside this office. Nothing is running.",
  },
  resolved: {
    label: "Resolved",
    color: "teal",
    description:
      "The matter was addressed. Changing it from here needs a reason.",
  },
  closed: {
    label: "Closed",
    color: "dark",
    description: "Closed with a recorded reason. Reopening is a separate act.",
  },
  reopened: {
    label: "Reopened",
    color: "grape",
    description: "Closed once and opened again. A normal state, not an error.",
  },
};
