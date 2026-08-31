import { findSeedComplaint, SEED_ACTOR, SEED_BODIES } from "@/lib/fixtures";
import type { SeedGovernmentBody } from "@/lib/fixtures";

import { HANDOFF_DISCLAIMER, HANDOFF_SENDER } from "./handoff.constants";
import type {
  DeliveryAttempt,
  FrozenRecipients,
  HandoffEvent,
  HandoffPreview,
  HandoffStatus,
  ReferencedEvidenceItem,
} from "./handoff.types";

/**
 * Dummy data for five handoff events, each anchored to a real seed
 * complaint so the identity is coherent with the registry and the workspace.
 *
 * Delete this file when `/api/v1/forwarding/events/{id}/` is wired;
 * `handoff.api.ts` is the only importer. No mock server and no artificial
 * latency, the same choice every other module's `.fixtures.ts` makes.
 */

interface HandoffFixture {
  id: string;
  complaintId: string;
  body: SeedGovernmentBody;
  status: HandoffStatus;
  /** `null` while `status === "ready"` — nothing has been confirmed yet. */
  confirmedAt: { bs: string; ad: string } | null;
  confirmedBy: string;
  reason: string;
  attempts: DeliveryAttempt[];
  evidence: ReferencedEvidenceItem[];
}

const bodyById = (id: string): SeedGovernmentBody =>
  SEED_BODIES.find((entry) => entry.id === id)!;

const FIXTURES: HandoffFixture[] = [
  // 1. ready — previewable, nothing confirmed yet.
  {
    id: "fwd-001",
    complaintId: "cmp-014",
    body: bodyById("gov-001"),
    status: "ready",
    confirmedAt: null,
    confirmedBy: "",
    reason: "",
    attempts: [],
    evidence: [
      { id: "ev-1", label: "sewage-overflow-01.jpg" },
      { id: "ev-2", label: "sewage-overflow-02.jpg" },
    ],
  },
  // 2. queued — confirmed minutes ago, the worker has not picked it up.
  //    This is the wireframe's own example (GN-2083-4KX92MB7QD).
  {
    id: "fwd-002",
    complaintId: "cmp-001",
    body: bodyById("gov-001"),
    status: "queued",
    confirmedAt: { bs: "2083-04-21", ad: "2026-08-05" },
    confirmedBy: SEED_ACTOR.displayName,
    reason: "Responsible body for piped supply in this ward.",
    attempts: [],
    evidence: [
      { id: "ev-3", label: "तस्बिर-पाइप.jpg" },
      { id: "ev-4", label: "meter-reading.xlsx" },
    ],
  },
  // 3. retrying — mid-backoff. Two transient failures so far, more expected.
  {
    id: "fwd-003",
    complaintId: "cmp-013",
    body: bodyById("gov-005"),
    status: "retrying",
    confirmedAt: { bs: "2083-04-20", ad: "2026-08-04" },
    confirmedBy: SEED_ACTOR.displayName,
    reason: "District education office is the responsible body for staffing.",
    attempts: [
      {
        id: "atmp-1",
        attemptNumber: 1,
        when: { bs: "2083-04-20", ad: "2026-08-04" },
        outcome: "retrying",
        smtpCode: 450,
        detail: "Mailbox temporarily unavailable. Will retry.",
      },
      {
        id: "atmp-2",
        attemptNumber: 2,
        when: { bs: "2083-04-20", ad: "2026-08-04" },
        outcome: "retrying",
        smtpCode: 421,
        detail: "Service not available, closing transmission channel.",
      },
    ],
    evidence: [{ id: "ev-5", label: "attendance-register-extract.pdf" }],
  },
  // 4. gave_up — a 550 address rejection. The fix lives in the console, not here.
  {
    id: "fwd-004",
    complaintId: "cmp-005",
    body: bodyById("gov-003"),
    status: "gave_up",
    confirmedAt: { bs: "2083-04-14", ad: "2026-07-29" },
    confirmedBy: SEED_ACTOR.displayName,
    reason: "Alleged payment demand before an emergency response.",
    attempts: [
      {
        id: "atmp-3",
        attemptNumber: 1,
        when: { bs: "2083-04-14", ad: "2026-07-29" },
        outcome: "retrying",
        smtpCode: 450,
        detail: "Mailbox temporarily unavailable. Will retry.",
      },
      {
        id: "atmp-4",
        attemptNumber: 2,
        when: { bs: "2083-04-15", ad: "2026-07-30" },
        outcome: "retrying",
        smtpCode: 450,
        detail: "Mailbox temporarily unavailable. Will retry.",
      },
      {
        id: "atmp-5",
        attemptNumber: 3,
        when: { bs: "2083-04-16", ad: "2026-07-31" },
        outcome: "gave_up",
        smtpCode: 550,
        detail: "Recipient address rejected: no such user here.",
      },
    ],
    evidence: [],
  },
  // 5. sent — the mail server accepted it. Nothing more can be known here.
  {
    id: "fwd-005",
    complaintId: "cmp-004",
    body: bodyById("gov-002"),
    status: "sent",
    confirmedAt: { bs: "2083-04-11", ad: "2026-07-26" },
    confirmedBy: SEED_ACTOR.displayName,
    reason: "Four lights out on a school route. Works division is responsible.",
    attempts: [
      {
        id: "atmp-6",
        attemptNumber: 1,
        when: { bs: "2083-04-11", ad: "2026-07-26" },
        outcome: "delivered",
        smtpCode: 250,
        detail: "Message accepted for delivery.",
      },
    ],
    evidence: [{ id: "ev-6", label: "light-locations.geojson" }],
  },
];

export class HandoffNotFoundError extends Error {
  constructor(id: string) {
    super(`No forwarding event with the id ${id}.`);
    this.name = "HandoffNotFoundError";
  }
}

/**
 * Resolve a handoff by the id the *queue* minted.
 *
 * The forwarding queue lists ten events; this module hand-authors five, one per
 * interesting state. The rest fall back to the first `sent` fixture carrying
 * their own id, so every row in the queue opens something real rather than a
 * 404.
 *
 * The fallback exists because the id contract runs between two modules and
 * nothing type-checks it — a queue row whose detail page 404s is only ever
 * found by walking the flow. It disappears with `handoff.fixtures.ts` when the
 * endpoints land.
 */
function findFixture(id: string): HandoffFixture {
  const fixture = FIXTURES.find((entry) => entry.id === id);
  if (fixture) return fixture;

  if (!/^fwd-\d{3}$/.test(id)) throw new HandoffNotFoundError(id);

  const settled = FIXTURES.find((entry) => entry.status === "sent");
  if (!settled) throw new HandoffNotFoundError(id);
  return { ...settled, id };
}

function subject(fixture: HandoffFixture): string {
  const complaint = findSeedComplaint(fixture.complaintId);
  const publicId = complaint?.publicId ?? fixture.complaintId;
  const title = complaint?.title ?? "";
  return `Complaint ${publicId} — ${title}`;
}

function recipientTo(fixture: HandoffFixture): string {
  return fixture.body.primaryRecipient ?? "";
}

function toFrozen(fixture: HandoffFixture): FrozenRecipients | null {
  if (fixture.status === "ready" || !fixture.confirmedAt) return null;
  return {
    to: recipientTo(fixture),
    cc: fixture.body.ccRecipients,
    subject: subject(fixture),
    confirmedBy: fixture.confirmedBy,
    confirmedAt: fixture.confirmedAt,
    reason: fixture.reason,
  };
}

/** `GET /forwarding/events/{id}/` */
export function getHandoffEventFixture(id: string): HandoffEvent {
  const fixture = findFixture(id);
  const complaint = findSeedComplaint(fixture.complaintId);

  return {
    id: fixture.id,
    complaintId: fixture.complaintId,
    complaintPublicId: complaint?.publicId ?? fixture.complaintId,
    bodyNameEn: fixture.body.nameEn,
    status: fixture.status,
    frozen: toFrozen(fixture),
    // The worker "has started" once at least one attempt exists and the
    // record has not yet settled — mirroring the race the real endpoint
    // computes server-side.
    canCancel:
      (fixture.status === "queued" || fixture.status === "retrying") &&
      fixture.attempts.length === 0,
    canArchive: fixture.status === "sent" || fixture.status === "gave_up",
  };
}

/** `GET /forwarding/events/{id}/attempts/` */
export function listHandoffAttemptsFixture(id: string): DeliveryAttempt[] {
  return findFixture(id).attempts;
}

/** `GET /forwarding/events/{id}/attachments/` — evidence names, never bytes. */
export function listReferencedEvidenceFixture(
  id: string,
): ReferencedEvidenceItem[] {
  return findFixture(id).evidence;
}

/** `GET /forwarding/events/{id}/preview/` */
export function getHandoffPreviewFixture(id: string): HandoffPreview {
  const fixture = findFixture(id);
  const complaint = findSeedComplaint(fixture.complaintId);
  const frozen = toFrozen(fixture);
  const confirmed = fixture.status !== "ready";

  return {
    eventId: fixture.id,
    complaintId: fixture.complaintId,
    complaintPublicId: complaint?.publicId ?? fixture.complaintId,
    bodyNameEn: fixture.body.nameEn,
    status: fixture.status,
    isConfirmed: confirmed,
    message: {
      from: HANDOFF_SENDER,
      to: frozen?.to ?? recipientTo(fixture),
      cc: frozen?.cc ?? fixture.body.ccRecipients,
      subject: frozen?.subject ?? subject(fixture),
      body: [
        `${fixture.body.nameEn},`,
        "",
        `The Ministry of Home Affairs has recorded the complaint referenced above and refers it to your office as the responsible body.`,
        "",
        `[complaint reference, classification summary, and the list of available evidence — no complainant identity, no attachment bytes]`,
      ].join("\n"),
      disclaimer: HANDOFF_DISCLAIMER,
      isFrozen: confirmed,
    },
    referencedEvidence: fixture.evidence,
  };
}

/** `POST /forwarding/events/{id}/confirm/` — throttled 60/h server-side, never auto-retried here. */
export function confirmHandoffFixture(
  id: string,
  reason: string,
): HandoffEvent {
  const fixture = findFixture(id);
  if (fixture.status !== "ready") {
    throw new Error("HANDOFF_ALREADY_CONFIRMED");
  }
  fixture.status = "queued";
  fixture.confirmedAt = { bs: "2083-04-23", ad: "2026-08-08" };
  fixture.confirmedBy = SEED_ACTOR.displayName;
  fixture.reason = reason;
  return getHandoffEventFixture(id);
}

/** `POST /forwarding/events/{id}/cancel/` — refused once the worker has started sending. */
export function cancelHandoffFixture(id: string, reason: string): HandoffEvent {
  void reason;
  const fixture = findFixture(id);
  const current = getHandoffEventFixture(id);
  if (!current.canCancel) {
    throw new Error("HANDOFF_CANCEL_REFUSED");
  }
  fixture.status = "cancelled";
  return getHandoffEventFixture(id);
}

/** `POST /forwarding/events/{id}/archive/` — only once the event has settled. */
export function archiveHandoffFixture(id: string): HandoffEvent {
  const fixture = findFixture(id);
  const current = getHandoffEventFixture(id);
  if (!current.canArchive) {
    throw new Error("HANDOFF_NOT_SETTLED");
  }
  fixture.status = "archived";
  return getHandoffEventFixture(id);
}

/** `POST /forwarding/events/{id}/return-to-draft/` — only before confirmation. */
export function returnHandoffToDraftFixture(id: string): {
  complaintId: string;
} {
  const fixture = findFixture(id);
  if (fixture.status !== "ready") {
    throw new Error("HANDOFF_ALREADY_CONFIRMED");
  }
  return { complaintId: fixture.complaintId };
}
