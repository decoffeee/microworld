/**
 * The handoff module's data contract.
 *
 * This module owns its own shapes rather than importing from
 * `modules/complaints/workspace` or `modules/queues/forwarding` — three
 * sibling modules are being built against the same UC-010/UC-011 flow at once,
 * and a shared type is a shared file, which is exactly the coupling the file
 * jail exists to prevent. When the real contract lands, `/sync-api gunaso
 * forwarding` reconciles the three independently.
 */

/** One instant, in both calendars, as every user-facing date arrives. */
export interface DualDate {
  bs: string;
  ad: string;
}

/**
 * The seven states a handoff event moves through.
 *
 * `ready` is pre-confirmation — the event exists (the draft was marked ready
 * in the workspace) but nothing has been sent and there is still something to
 * decide. Everything from `queued` onward is a consequence of the operator's
 * confirm click and cannot be undone by editing this record.
 *
 * `sent`, `gave_up`, `cancelled` and `archived` are **terminal** — see
 * `isTerminalHandoffStatus` in `handoff.constants.ts`. Polling stops there and
 * nothing on this screen moves the record out of one.
 */
export type HandoffStatus =
  | "ready"
  | "queued"
  | "retrying"
  | "gave_up"
  | "sent"
  | "cancelled"
  | "archived";

/** A file named in the message body — never the bytes themselves. */
export interface ReferencedEvidenceItem {
  id: string;
  label: string;
}

/**
 * The rendered message, as the preview screen shows it.
 *
 * `isFrozen` is the field the preview page branches its whole read-only
 * behaviour on: `false` while the recipients are still a live directory
 * lookup, `true` from the moment of confirmation onward, at which point this
 * same shape is re-labelled as history rather than replaced by a different
 * one.
 */
export interface HandoffMessagePreview {
  /** Fixed per deployment. Rendered as a fact — there is no field to edit it. */
  from: string;
  to: string;
  cc: string[];
  subject: string;
  body: string;
  disclaimer: string;
  isFrozen: boolean;
}

/** `GET /forwarding/events/{id}/preview/` */
export interface HandoffPreview {
  eventId: string;
  complaintId: string;
  complaintPublicId: string;
  bodyNameEn: string;
  status: HandoffStatus;
  message: HandoffMessagePreview;
  referencedEvidence: ReferencedEvidenceItem[];
  /** True once `status` has left `ready` — the preview screen no longer accepts a confirm. */
  isConfirmed: boolean;
}

/**
 * The recipients and reason exactly as they were at the moment of
 * confirmation.
 *
 * This is a **snapshot**, not a re-read of the directory. If the government
 * body's address changes afterwards, this object does not — and a retry uses
 * these values, not the current directory. See "Frozen record" in
 * `handoff.detail.md`-equivalent copy inside `frozen-record-panel.tsx`.
 */
export interface FrozenRecipients {
  to: string;
  cc: string[];
  subject: string;
  confirmedBy: string;
  confirmedAt: DualDate;
  reason: string;
}

/**
 * Whether a delivery attempt landed, is still being retried, or has been
 * given up on.
 *
 * `retrying` and `gave_up` must never be rendered as the same colour or the
 * same word — a still-moving record and a stalled one look identical from a
 * glance otherwise, and the two need opposite reactions from whoever is
 * reading this screen.
 */
export type DeliveryOutcome = "retrying" | "gave_up" | "delivered";

/** One row of the append-only delivery trail. A retry adds a row; it never rewrites one. */
export interface DeliveryAttempt {
  id: string;
  attemptNumber: number;
  when: DualDate;
  outcome: DeliveryOutcome;
  /** The SMTP reply code, when the mail server answered at all. */
  smtpCode: number | null;
  detail: string;
}

/** `GET /forwarding/events/{id}/` */
export interface HandoffEvent {
  id: string;
  complaintId: string;
  complaintPublicId: string;
  bodyNameEn: string;
  status: HandoffStatus;
  /** `null` until confirmed — the detail route is only meaningful after that point. */
  frozen: FrozenRecipients | null;
  /**
   * Server-computed, never inferred client-side from `status` alone: a race
   * with the worker means `status` can still read `queued` for a moment after
   * the worker has actually started sending.
   */
  canCancel: boolean;
  /** Only once the event has settled into a terminal state. */
  canArchive: boolean;
}
