import { findSeedComplaint, SEED_ACTOR } from "@/lib/fixtures";

import { renderTemplate } from "./notification-compose.utils";
import type {
  ComplaintOccurrence,
  NotificationComplaintContext,
  NotificationComposeFormValues,
  NotificationDispatchAttempt,
  NotificationEvent,
  NotificationPurpose,
  NotificationRecipient,
  NotificationTemplate,
} from "./notification-compose.types";

/**
 * Dummy notification data. **Delete this file when the endpoints land** — see
 * `notification-compose.api.ts`.
 *
 * Reads complaint identity from the shared seed (`apps/gunaso/lib/fixtures`) so
 * this module never invents a complaint, then layers its own templates,
 * occurrences, and notification events on top — the same split
 * `registry.fixtures.ts` uses.
 */

const FEATURED_COMPLAINT_ID = "cmp-001";

/**
 * The public-facing wording for each status, distinct from the registry's own
 * internal `STATUS_LABELS` — a complainant reads "Forwarded to responsible
 * body", never the operator's `forwarding_failed` enum value.
 */
const PUBLIC_STATUS_LABELS: Record<string, string> = {
  draft: "Received",
  registered: "Registered",
  under_classification: "Under review",
  ready_to_forward: "Under review",
  forwarded: "Forwarded to responsible body",
  forwarding_failed: "Under review",
  awaiting_manual_update: "Under review",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

/**
 * Projects the shared seed into what this module's templates can reference.
 * `destinationBodyName` and `resolutionSummary` are approximated from the
 * seed's free-text fields — there is no dedicated seed field for either, and
 * inventing one just for this module would duplicate the forwarding queue's own
 * concern.
 */
export function getComplaintContextFixture(
  complaintId: string,
): NotificationComplaintContext {
  const seed = findSeedComplaint(complaintId);
  if (!seed) throw new Error(`Complaint ${complaintId} not found`);

  return {
    id: seed.id,
    publicId: seed.publicId ?? seed.id,
    title: seed.title,
    publicStatusLabel: PUBLIC_STATUS_LABELS[seed.status] ?? "Under review",
    complainantName: seed.identityMode === "identified" ? "Ram Bahadur" : "",
    destinationBodyName:
      seed.status === "forwarded" || seed.status === "forwarding_failed"
        ? "Department of Water Supply and Sewerage Management"
        : "",
    resolutionSummary: seed.status === "resolved" ? seed.staffSummary : "",
  };
}

// ── Templates ────────────────────────────────────────────────────────────────
//
// Four templates, one purpose left without an active one on purpose (see
// `TEMPLATES` below) — that gap is what exercises the compose page's
// "no active template" state rather than that state being untestable dead code.

export const TEMPLATES: NotificationTemplate[] = [
  {
    id: "tpl-registration",
    purpose: "registration_confirmation",
    channel: "email",
    isActive: true,
    name: "Registration confirmation — email",
    subject: "Your complaint {{complaintPublicId}} has been registered",
    body: "Your complaint {{complaintPublicId}} has been registered and is now {{publicStatus}}. For assistance contact the Hello Griha desk.",
    variables: ["complaintPublicId", "publicStatus"],
  },
  {
    id: "tpl-response-published",
    purpose: "response_published",
    channel: "email",
    isActive: true,
    name: "Response published — email",
    subject: "Update on your complaint {{complaintPublicId}}",
    body: 'A response is available for your complaint {{complaintPublicId}}. Its current status is "{{publicStatus}}". For assistance contact the Hello Griha desk.',
    variables: ["complaintPublicId", "publicStatus"],
  },
  {
    id: "tpl-forwarded",
    purpose: "forwarded_notice",
    channel: "email",
    isActive: true,
    name: "Forwarded notice — email",
    subject: "Your complaint {{complaintPublicId}} has been forwarded",
    body: "Your complaint {{complaintPublicId}} has been forwarded to {{destinationBodyName}} on {{occurrenceDate}}. For assistance contact the Hello Griha desk.",
    variables: ["complaintPublicId", "destinationBodyName", "occurrenceDate"],
  },
  // `resolution_notice` deliberately has no active template — see the compose
  // module's "no active template" state, which surfaces this as a crossing into
  // the (not-yet-built) template console rather than a silently empty select.
  {
    id: "tpl-resolution-inactive",
    purpose: "resolution_notice",
    channel: "email",
    isActive: false,
    name: "Resolution notice — email (inactive draft)",
    subject: "Your complaint {{complaintPublicId}} has been resolved",
    body: "Your complaint {{complaintPublicId}} has been resolved. Summary: {{resolutionSummary}}.",
    variables: ["complaintPublicId", "resolutionSummary"],
  },
];

export function listTemplatesFixture(): NotificationTemplate[] {
  return TEMPLATES;
}

// ── Occurrences ──────────────────────────────────────────────────────────────
//
// A handful of timestamped events on the featured complaint, each eligible
// under exactly one purpose. This is the list the occurrence picker renders —
// "the specific event, not the complaint" (see `.types.ts`).

const OCCURRENCES: ComplaintOccurrence[] = [
  {
    id: "occ-1",
    complaintId: FEATURED_COMPLAINT_ID,
    purpose: "registration_confirmation",
    label: "Registered",
    occurredAtBs: "2083-04-21",
    occurredAtAd: "2026-08-05",
  },
  {
    id: "occ-2",
    complaintId: FEATURED_COMPLAINT_ID,
    purpose: "response_published",
    label: "Published response",
    occurredAtBs: "2083-04-20",
    occurredAtAd: "2026-08-04",
  },
  {
    id: "occ-3",
    complaintId: FEATURED_COMPLAINT_ID,
    purpose: "forwarded_notice",
    label: "Handoff confirmed",
    occurredAtBs: "2083-04-19",
    occurredAtAd: "2026-08-03",
  },
];

export function listOccurrencesFixture(
  complaintId: string,
): ComplaintOccurrence[] {
  return OCCURRENCES.filter((row) => row.complaintId === complaintId);
}

// ── Notification events ─────────────────────────────────────────────────────

const RECIPIENT_TO: NotificationRecipient = {
  id: "rcpt-1",
  address: "ram.bahadur@example.com",
  kind: "to",
};

function attempts(
  entries: [NotificationDispatchAttempt["outcome"], string, string][],
): NotificationDispatchAttempt[] {
  return entries.map(([outcome, timestamp, detail], index) => ({
    id: `att-${index + 1}`,
    attemptNumber: index + 1,
    timestamp,
    outcome,
    detail,
  }));
}

const SEED_EVENTS: NotificationEvent[] = [
  {
    id: "ntf-001",
    complaintId: FEATURED_COMPLAINT_ID,
    complaintPublicId: "GN-2083-4KX92MB7QD",
    purpose: "response_published",
    channel: "email",
    occurrenceId: "occ-2",
    occurrenceLabel: "Published response · 2083-04-20 16:12",
    templateId: "tpl-response-published",
    status: "queued",
    recipients: [RECIPIENT_TO],
    subject: "Update on your complaint GN-2083-4KX92MB7QD",
    body: 'A response is available for your complaint GN-2083-4KX92MB7QD. Its current status is "forwarded to responsible body". For assistance contact the Hello Griha desk.',
    requestedBy: SEED_ACTOR.displayName,
    queuedAtBs: "2083-04-21",
    queuedAtAd: "2026-08-05",
    attempts: [],
  },
  {
    id: "ntf-002",
    complaintId: FEATURED_COMPLAINT_ID,
    complaintPublicId: "GN-2083-4KX92MB7QD",
    purpose: "registration_confirmation",
    channel: "email",
    occurrenceId: "occ-1",
    occurrenceLabel: "Registered · 2083-04-21 09:02",
    templateId: "tpl-registration",
    status: "sent",
    recipients: [RECIPIENT_TO],
    subject: "Your complaint GN-2083-4KX92MB7QD has been registered",
    body: "Your complaint GN-2083-4KX92MB7QD has been registered and is now Registered. For assistance contact the Hello Griha desk.",
    requestedBy: SEED_ACTOR.displayName,
    queuedAtBs: "2083-04-21",
    queuedAtAd: "2026-08-05",
    attempts: attempts([
      ["success", "04-21 09:05", "250 Message accepted for delivery"],
    ]),
  },
  // The one SMS event in the set — queued, then failed on its first (and
  // only) attempt because no gateway exists in this release. The row says
  // exactly that rather than looking like an ordinary transient failure —
  // see `.types.ts` → `NotificationChannel` and the detail page's
  // behavioural rules.
  {
    id: "ntf-003",
    complaintId: FEATURED_COMPLAINT_ID,
    complaintPublicId: "GN-2083-4KX92MB7QD",
    purpose: "forwarded_notice",
    channel: "sms",
    occurrenceId: "occ-3",
    occurrenceLabel: "Handoff confirmed · 2083-04-19 11:40",
    templateId: "tpl-forwarded",
    status: "permanent_failure",
    recipients: [{ id: "rcpt-2", address: "+977-98XXXXXXXX", kind: "to" }],
    subject: "Your complaint GN-2083-4KX92MB7QD has been forwarded",
    body: "Your complaint GN-2083-4KX92MB7QD has been forwarded to Department of Water Supply and Sewerage Management on 2083-04-19. For assistance contact the Hello Griha desk.",
    requestedBy: SEED_ACTOR.displayName,
    queuedAtBs: "2083-04-19",
    queuedAtAd: "2026-08-03",
    attempts: attempts([
      [
        "permanent_failure",
        "08-03 11:41",
        "No SMS gateway is configured in this release.",
      ],
    ]),
  },
];

const EVENTS = new Map<string, NotificationEvent>(
  SEED_EVENTS.map((event) => [event.id, event]),
);

let nextEventId = 100;

/**
 * Resolve a notification by the id the *queue* minted.
 *
 * The notification queue lists twelve events; this module hand-authors three,
 * covering the states worth reading in detail. The rest fall back to the first
 * seeded event carrying their own id, so every row in the queue opens something
 * real rather than a 404.
 *
 * The id contract runs between two modules and nothing type-checks it — a queue
 * row whose detail page 404s is only found by walking the flow. This goes with
 * `notification-compose.fixtures.ts` when the endpoints land.
 */
export function getNotificationEventFixture(id: string): NotificationEvent {
  const event = EVENTS.get(id);
  if (event) return event;

  const [fallback] = SEED_EVENTS;
  if (!/^ntf-\d{3}$/.test(id) || !fallback) {
    throw new Error(`Notification ${id} not found`);
  }
  return { ...fallback, id };
}

/**
 * Simulates one dispatch attempt landing on a `queued` event, purely so the
 * detail page's polling has something to observe changing over a session. A
 * real worker does this out of band; this stub just advances state a little
 * further on every read past the first, which is honest about being a stub
 * rather than pretending to be a live queue.
 */
export function pollNotificationEventFixture(id: string): NotificationEvent {
  const event = getNotificationEventFixture(id);
  if (event.status === "queued" && event.channel === "email") {
    event.status = "sent";
    event.attempts = attempts([
      ["success", "04-21 09:31", "250 Message accepted for delivery"],
    ]);
  }
  return event;
}

/**
 * `POST /notifications/events/` + `.../queue/`, modelled as one call.
 *
 * **The dedup rule the whole compose screen is built around:** a notification
 * of the same `purpose`, about the same `complaintId`, to the same `to`
 * address, is treated as one — *regardless of which occurrence was named*.
 * When a match exists, this returns the **existing** event rather than
 * creating a second one. The caller (the compose page) cannot tell the two
 * cases apart from the response, which mirrors the "accepted and never sent,
 * with no error" rule (see `.types.ts` → `ComplaintOccurrence`).
 */
export function queueNotificationFixture(
  complaintId: string,
  values: NotificationComposeFormValues,
  template: NotificationTemplate,
): NotificationEvent {
  const toAddress = values.recipients.find((r) => r.kind === "to")?.address;

  const duplicate = [...EVENTS.values()].find(
    (event) =>
      event.complaintId === complaintId &&
      event.purpose === values.purpose &&
      event.recipients.some((r) => r.kind === "to" && r.address === toAddress),
  );
  if (duplicate) return duplicate;

  const occurrence = OCCURRENCES.find((row) => row.id === values.occurrenceId);
  const complaint = getComplaintContextFixture(complaintId);

  nextEventId += 1;
  const id = `ntf-${nextEventId}`;
  const subject = renderTemplate(template.subject, values.variables);
  const body = renderTemplate(template.body, values.variables);

  const event: NotificationEvent = {
    id,
    complaintId,
    complaintPublicId: complaint.publicId,
    // The form models "nothing chosen yet" as `""`, so the cast has to drop the
    // empty string, not merely the nullish case — the schema has already
    // refused an empty purpose by the time this runs.
    purpose: values.purpose as NotificationPurpose,
    channel: template.channel,
    occurrenceId: values.occurrenceId,
    occurrenceLabel: occurrence
      ? `${occurrence.label} · ${occurrence.occurredAtBs}`
      : "",
    templateId: template.id,
    status: "queued",
    recipients: values.recipients,
    subject,
    body,
    requestedBy: SEED_ACTOR.displayName,
    queuedAtBs: "2083-04-23",
    queuedAtAd: "2026-08-07",
    attempts: [],
  };
  EVENTS.set(id, event);
  return event;
}

export function cancelNotificationFixture(id: string): NotificationEvent {
  const event = getNotificationEventFixture(id);
  if (event.status !== "queued") {
    // Mirrors the handoff detail's own rule: refused once sending has started.
    throw new Error("CANCEL_REFUSED_ALREADY_SENDING");
  }
  event.status = "cancelled";
  return event;
}

export function archiveNotificationFixture(id: string): NotificationEvent {
  const event = getNotificationEventFixture(id);
  const settled: NotificationEvent["status"][] = [
    "sent",
    "permanent_failure",
    "cancelled",
  ];
  if (!settled.includes(event.status)) {
    throw new Error("ARCHIVE_REFUSED_NOT_SETTLED");
  }
  event.status = "archived";
  return event;
}
