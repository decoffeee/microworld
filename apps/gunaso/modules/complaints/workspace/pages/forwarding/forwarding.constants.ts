import type { ForwardingEventStatus } from "./forwarding.types";

/**
 * The five-step strip.
 *
 * This tab owns steps 1 and 2 only — `ready` navigates to
 * `/forwarding/{eventId}/preview`, which owns 3 and 4. The strip still shows
 * all five so an operator always sees the whole journey, not just the part
 * this screen does. **The steps cannot be collapsed** — the preview step is
 * where a person sees exactly what will leave the ministry, which is the
 * entire point of it existing as its own step.
 */
export const FORWARDING_STEPS = [
  {
    key: "draft",
    label: "1 · Draft",
    caption: "Choose the body, write the message, cite the cleared evidence.",
  },
  {
    key: "ready",
    label: "2 · Mark ready",
    caption: "Locks the draft and hands it to the preview screen.",
  },
  {
    key: "preview",
    label: "3 · Preview",
    caption: "See exactly what will leave the ministry, word for word.",
  },
  {
    key: "confirm",
    label: "4 · Confirm",
    caption: "The last reversible moment. After this it is queued to send.",
  },
  {
    key: "delivery",
    label: "5 · Delivery",
    caption:
      "What the mail server actually did. This — not any button — sets the complaint's forwarding status.",
  },
] as const;

export type ForwardingStepKey = (typeof FORWARDING_STEPS)[number]["key"];

/** Display label for a previous handoff's chip. */
export const FORWARDING_EVENT_STATUS_LABEL: Record<
  ForwardingEventStatus,
  string
> = {
  draft: "draft",
  ready: "ready",
  confirmed: "confirmed",
  sent: "sent",
  delivery_failed: "delivery failed",
};

/** Composes the default subject line for a new draft. Always English. */
export function defaultForwardingSubject(
  complaintTitle: string,
  complaintPublicId: string | null,
): string {
  const label = complaintPublicId
    ? `Complaint ${complaintPublicId}`
    : "Complaint";
  return complaintTitle ? `${label} — ${complaintTitle}` : label;
}
