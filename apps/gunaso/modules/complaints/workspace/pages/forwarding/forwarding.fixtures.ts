import { findSeedComplaint, SEED_BODIES } from "@/lib/fixtures";

import type {
  ForwardableAttachment,
  ForwardingBody,
  ForwardingDraftPayload,
  ForwardingEvent,
} from "./forwarding.types";

/**
 * Dummy forwarding data. **Delete this file when the endpoints land** — see
 * `forwarding.api.ts`.
 *
 * Projects `SEED_BODIES` (never invents a body). `cmp-010` carries a sent
 * handoff and a draft behind it — the two-row case the "previous handoffs"
 * list exists for. `cmp-001` carries one previous *sent* handoff plus two
 * forwardable files — one cleared by ordinary inspection, one cleared by
 * administrator override. `gov-004` (no primary recipient) and `gov-005`
 * (`isSendable: false`) are left exactly as the seed defines them; this file
 * does not patch either into a sendable shape, because the whole point of
 * those two rows is to exercise the picker's exclusion logic.
 */

let nextEventSeq = 3;

/** In-memory event log, mutated by the create/patch/ready/cancel fixtures. */
const EVENTS: ForwardingEvent[] = [
  // `cmp-010` — the worked example: one handoff that actually left the
  // ministry, and one draft sitting behind it. Two rows on one complaint is
  // the case the "previous handoffs" list exists for; a complaint may be
  // handed to more than one body, and neither row is a field on the complaint.
  {
    id: "fwd-010-1",
    complaintId: "cmp-010",
    status: "sent",
    bodyId: "gov-003",
    bodyNameEn: "District Health Office, Kathmandu",
    bodyNameNe: "जिल्ला स्वास्थ्य कार्यालय, काठमाडौँ",
    subject:
      "Complaint GN-2083-7CQF5NW3HT — health post closed during posted hours",
    message:
      "The District Health Office is asked to explain an unannounced closure of the ward health post on 2083-04-22, and to confirm the hours currently posted at the door. This is the third such report since Jestha.",
    referencedAttachmentIds: ["fwd-att-010-1"],
    createdAt: { bs: "2083-04-23", ad: "2026-08-07" },
    sentAt: { bs: "2083-04-24", ad: "2026-08-08" },
  },
  {
    id: "fwd-010-2",
    complaintId: "cmp-010",
    status: "draft",
    bodyId: "gov-002",
    bodyNameEn: "Kathmandu Metropolitan City — Works Division",
    bodyNameNe: "काठमाडौँ महानगरपालिका — निर्माण महाशाखा",
    subject: "Complaint GN-2083-7CQF5NW3HT — signage at the ward health post",
    message:
      "Draft. Ask whether the posted-hours board is the ward's to maintain before this is marked ready.",
    referencedAttachmentIds: [],
    createdAt: { bs: "2083-04-25", ad: "2026-08-09" },
    sentAt: null,
  },
  {
    id: "fwd-001",
    complaintId: "cmp-001",
    status: "sent",
    bodyId: "gov-001",
    bodyNameEn: "Kathmandu Metropolitan City — Water Division",
    bodyNameNe: "काठमाडौँ महानगरपालिका — खानेपानी महाशाखा",
    subject: "Complaint GN-2083-4KX92MB7QD — water supply interruption, Ward 6",
    message:
      "The Water Division is asked to look into a nine-day supply outage in Ward 6, attributed to a failed pump motor with no replacement ordered.",
    referencedAttachmentIds: ["fwd-att-001"],
    createdAt: { bs: "2083-04-18", ad: "2026-08-02" },
    sentAt: { bs: "2083-04-19", ad: "2026-08-03" },
  },
];

/** Forwardable files, keyed by complaint id. Only `cmp-001` is populated. */
const FORWARDABLE_ATTACHMENTS: Record<string, ForwardableAttachment[]> = {
  "cmp-010": [
    {
      id: "fwd-att-010-1",
      filename: "स्वास्थ्य-चौकी-सूचना.jpg",
      isCertifiedClean: true,
      clearedByOverride: false,
    },
  ],
  "cmp-001": [
    {
      id: "fwd-att-001",
      filename: "तस्बिर-पाइप.jpg",
      isCertifiedClean: true,
      clearedByOverride: false,
    },
    {
      id: "fwd-att-002",
      filename: "meter-reading.xlsx",
      isCertifiedClean: true,
      clearedByOverride: true,
    },
  ],
};

/**
 * How many files on the complaint are still awaiting inspection and
 * therefore cannot be offered — the fact the panel states next to the
 * checkboxes rather than leaving silent.
 */
const AWAITING_INSPECTION_COUNT: Record<string, number> = {
  // Three files on the complaint, one offerable — the other two are still in
  // quarantine or held, which is exactly what the panel says out loud.
  "cmp-010": 2,
  "cmp-001": 7,
};

export function listForwardingBodiesFixture(): ForwardingBody[] {
  return SEED_BODIES.map((body) => ({
    id: body.id,
    nameEn: body.nameEn,
    nameNe: body.nameNe,
    isSendable: body.isSendable,
    hasPrimaryRecipient: body.primaryRecipient !== null,
  }));
}

export function listForwardingEventsFixture(
  complaintId: string,
): ForwardingEvent[] {
  return EVENTS.filter((event) => event.complaintId === complaintId).sort(
    (a, b) => b.createdAt.ad.localeCompare(a.createdAt.ad),
  );
}

export function createForwardingEventFixture(
  complaintId: string,
  payload: ForwardingDraftPayload,
): ForwardingEvent {
  const complaint = findSeedComplaint(complaintId);
  const body = SEED_BODIES.find((candidate) => candidate.id === payload.bodyId);
  if (!body) {
    throw new Error(`No such government body: ${payload.bodyId}`);
  }

  const event: ForwardingEvent = {
    id: `fwd-${String(nextEventSeq++).padStart(3, "0")}`,
    complaintId,
    status: "draft",
    bodyId: body.id,
    bodyNameEn: body.nameEn,
    bodyNameNe: body.nameNe,
    subject: payload.subject,
    message: payload.message,
    referencedAttachmentIds: payload.attachmentIds,
    createdAt: complaint?.registeredAt ?? {
      bs: "2083-04-21",
      ad: "2026-08-05",
    },
    sentAt: null,
  };
  EVENTS.push(event);
  return event;
}

export function patchForwardingEventFixture(
  eventId: string,
  payload: ForwardingDraftPayload,
): ForwardingEvent {
  const event = EVENTS.find((candidate) => candidate.id === eventId);
  if (!event) {
    throw new Error(`No such forwarding event: ${eventId}`);
  }
  const body = SEED_BODIES.find((candidate) => candidate.id === payload.bodyId);
  if (!body) {
    throw new Error(`No such government body: ${payload.bodyId}`);
  }

  event.bodyId = body.id;
  event.bodyNameEn = body.nameEn;
  event.bodyNameNe = body.nameNe;
  event.subject = payload.subject;
  event.message = payload.message;
  event.referencedAttachmentIds = payload.attachmentIds;
  return event;
}

export function markForwardingEventReadyFixture(
  eventId: string,
): ForwardingEvent {
  const event = EVENTS.find((candidate) => candidate.id === eventId);
  if (!event) {
    throw new Error(`No such forwarding event: ${eventId}`);
  }
  event.status = "ready";
  return event;
}

export function cancelForwardingEventFixture(eventId: string): void {
  const index = EVENTS.findIndex((candidate) => candidate.id === eventId);
  if (index === -1) return;
  // Only a draft may be cancelled from this tab — a ready/confirmed/sent
  // event ignores the request rather than silently deleting sent history.
  if (EVENTS[index]!.status !== "draft") return;
  EVENTS.splice(index, 1);
}

export function listForwardableAttachmentsFixture(
  complaintId: string,
): ForwardableAttachment[] {
  return FORWARDABLE_ATTACHMENTS[complaintId] ?? [];
}

export function awaitingInspectionCountFixture(complaintId: string): number {
  return AWAITING_INSPECTION_COUNT[complaintId] ?? 0;
}
