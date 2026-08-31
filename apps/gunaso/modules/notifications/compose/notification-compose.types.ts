/**
 * The notification module's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so these
 * shapes are the frontend's proposal, derived from `.references/ux-flows/wireframes/
 * notification-compose.html` and `forwarding-detail.html` (the detail page is
 * explicitly "the same shape as the handoff detail") — not a digest of
 * `/sync-api`. When the real contract arrives, run `/sync-api gunaso
 * notifications` and reconcile this file against it — `notification-compose.api.ts`
 * is the only other place that has to move.
 */

/**
 * What the message is for. Each purpose maps to at most one **active** template
 * per channel — see `NotificationTemplate`.
 *
 * Deliberately small. Every value here corresponds to a real UC-012 scenario;
 * a purpose with no wireframe walkthrough is not invented speculatively.
 */
export type NotificationPurpose =
  | "registration_confirmation"
  | "response_published"
  | "forwarded_notice"
  | "resolution_notice";

/**
 * Email is the only channel this release can actually send (see
 * `notification-compose.constants.ts` → `SMS_UNAVAILABLE_REASON`). `sms` still
 * exists as a value — a historical or administrator-requested SMS row can exist
 * in the data — but the compose form never offers it as a live choice.
 */
export type NotificationChannel = "email" | "sms";

/**
 * The notification lifecycle (UC-012).
 *
 * `draft | queued → sending → sent | temporary_failure | permanent_failure →
 * archived`, plus `cancelled` as an off-ramp from `queued`. `temporary_failure`
 * is not drawn on the detail screen as a dead end — the same backoff logic the
 * forwarding queue uses is expected to retry it — but nothing here promises a
 * next attempt time, because no endpoint reports one for this resource yet.
 *
 * Terminal for polling purposes: `sent`, `permanent_failure`, `cancelled`,
 * `archived`. `usePollingInterval`'s `isTerminal` reads exactly this set.
 */
export type NotificationStatus =
  | "draft"
  | "queued"
  | "sending"
  | "sent"
  | "temporary_failure"
  | "permanent_failure"
  | "cancelled"
  | "archived";

/** One placeholder a template's wording can reference. */
export type TemplateVariableKey =
  | "complaintPublicId"
  | "publicStatus"
  | "complainantName"
  | "occurrenceDate"
  | "destinationBodyName"
  | "resolutionSummary";

/**
 * A specific, timestamped event on a complaint — **not the complaint itself**.
 *
 * This is the whole point of the occurrence picker (see the module's
 * `docs/AI.md` and the `.wf-stop` block in the wireframe): two notifications of
 * the same purpose, about the same complaint, to the same address collapse into
 * one — regardless of which occurrence was named. Naming the specific event does
 * not defeat that collision; it is what the operator uses to say *when* this
 * happened, not a second key that widens the dedup.
 */
export interface ComplaintOccurrence {
  id: string;
  complaintId: string;
  /** Which purpose this event is eligible to be notified under. */
  purpose: NotificationPurpose;
  /** A short label, e.g. "Published response". */
  label: string;
  occurredAtBs: string;
  occurredAtAd: string;
}

/**
 * Wording for one purpose, on one channel.
 *
 * `variables` is the list this whole module is built around: the compose form's
 * "Values this wording needs" section is **generated from this array**, never
 * guessed or hand-maintained in the frontend. A template with `resolutionSummary`
 * in its list grows that field on the form the moment it is saved in the
 * (not-yet-built) template console; the compose module never special-cases a
 * purpose by name to decide which fields to show.
 */
export interface NotificationTemplate {
  id: string;
  purpose: NotificationPurpose;
  channel: NotificationChannel;
  /** Exactly one template may be active per `(purpose, channel)` pair. */
  isActive: boolean;
  name: string;
  /** `{{variableKey}}` placeholders, matched against `variables` below. */
  subject: string;
  body: string;
  variables: TemplateVariableKey[];
}

export type RecipientKind = "to" | "cc";

export interface NotificationRecipient {
  id: string;
  address: string;
  kind: RecipientKind;
}

/**
 * One dispatch attempt, rendered through `AppendOnlyTrail`.
 *
 * Append-only for the same reason the forwarding queue's attempts are: a retry
 * never rewrites an earlier row, so "how many times has this been tried, and
 * what happened each time" is always answerable from the list itself.
 */
export interface NotificationDispatchAttempt {
  id: string;
  attemptNumber: number;
  /** Pre-formatted by the API, e.g. `"04-21 11:31"`. */
  timestamp: string;
  outcome: "success" | "temporary_failure" | "permanent_failure";
  /** The SMTP- or gateway-level detail, e.g. "connection timed out". */
  detail: string;
}

/**
 * One notification, in full — `GET /notifications/events/{id}/`.
 *
 * `recipients`, `subject`, and `body` are the **frozen record**: resolved and
 * written once, at the moment `POST .../queue/` succeeds. Nothing in this type
 * is re-derived from the live complaint, the live template, or the live
 * directory on a later read — that is the entire point of freezing (see the
 * module's `docs/AI.md`).
 */
export interface NotificationEvent {
  id: string;
  complaintId: string;
  complaintPublicId: string;
  purpose: NotificationPurpose;
  channel: NotificationChannel;
  occurrenceId: string;
  /** The occurrence's label, frozen at queue time — not re-read from the live list. */
  occurrenceLabel: string;
  templateId: string;
  status: NotificationStatus;
  recipients: NotificationRecipient[];
  subject: string;
  body: string;
  requestedBy: string;
  queuedAtBs: string;
  queuedAtAd: string;
  attempts: NotificationDispatchAttempt[];
}

/** `GET /notifications/events/` list params — the queue module's own concern. */
export interface NotificationEventListParams {
  page: number;
  pageSize: number;
  complaintId?: string;
}

export interface NotificationEventListResult {
  rows: NotificationEvent[];
  total: number;
}

/**
 * What the compose form submits — `POST /notifications/events/` followed by
 * `POST .../queue/` (modelled here as one call; see `notification-compose.api.ts`).
 *
 * `variables` is intentionally `Record<string, string>` rather than a keyed
 * object over `TemplateVariableKey` — see `notification-compose.schema.ts` for
 * why a dynamic, per-template field set cannot be a static Zod shape, and how
 * the required-ness of each key is still enforced.
 *
 * The index signature lives here and **not** on `NotificationEvent` or any other
 * domain entity — `FormWrapper` constrains its generic to
 * `Record<string, unknown>`, so only the form's own value type carries one
 * (CLAUDE.md → Anti-Patterns; mirrors `ComplaintFormValues` in the registry
 * module).
 */
export interface NotificationComposeFormValues extends Record<string, unknown> {
  purpose: NotificationPurpose | "";
  occurrenceId: string;
  recipients: NotificationRecipient[];
  variables: Record<string, string>;
}

/**
 * A trimmed-down read of the complaint this notification is about — resolved
 * from the shared fixture seed (`apps/gunaso/lib/fixtures`), never from the
 * registry module. The two modules describe the same complaint independently on
 * purpose (see the registry module's own `docs/AI.md` on why the vocabulary is
 * exported rather than shared as a live dependency) — notifications only needs
 * the handful of facts its templates can reference.
 */
export interface NotificationComplaintContext {
  id: string;
  publicId: string;
  title: string;
  /** The citizen-facing wording for the current status, e.g. "Forwarded to responsible body". */
  publicStatusLabel: string;
  complainantName: string;
  /** The most recently resolved forwarding destination, if any. */
  destinationBodyName: string;
  resolutionSummary: string;
}
