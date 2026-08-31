import { SEED_BODIES, findSeedComplaint } from "@/lib/fixtures";

import type {
  ForwardingEvent,
  ForwardingEventListParams,
  ForwardingEventListResult,
  ForwardingQueueView,
} from "./forwarding-queue.types";

/**
 * Dummy forwarding-queue data. **Delete this file when the endpoint lands** —
 * see `forwarding-queue.api.ts`.
 *
 * Projected from `SEED_COMPLAINTS` and `SEED_BODIES`, the shared seed —
 * `apps/gunaso/lib/fixtures/index.ts` is the only place this module reads that
 * seed from (its own comment says so). Ten events, one of each state this
 * module cares about, chosen to break the layout the way real traffic would:
 *
 * - `fwd-001` — the system gave up, and the failure was the mail server
 *   rejecting the address outright (550). This is the row the inline "retrying
 *   cannot help" note is written for.
 * - `fwd-002` — mid-backoff, so `nextAttemptAt` is in the future and the
 *   failure was a timeout, the case the automatic backoff exists to ride out.
 * - `fwd-003` / `fwd-004` — two queued items, one that has been sitting for
 *   most of an hour and one queued minutes ago.
 * - `fwd-005` … `fwd-007` — sent, so the "accepted, not read" caveat has
 *   somewhere to render.
 * - `fwd-008` — mid-send, `lastOutcome` still `null` because no attempt has
 *   resolved yet.
 * - `fwd-009` — cancelled: a former address rejection an administrator
 *   withdrew after correcting the directory, rather than leaving it to retry
 *   forever against the address that was wrong.
 * - `fwd-010` — archived, long settled.
 *
 * Timestamps are offsets from module-load time rather than fixed strings, so
 * the "queued 4 minutes ago" reads honestly across a demo session instead of
 * drifting further from "now" every day this file goes unedited.
 */

const NOW = Date.now();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function ago(ms: number): string {
  return new Date(NOW - ms).toISOString();
}
function ahead(ms: number): string {
  return new Date(NOW + ms).toISOString();
}

function bodyName(id: string): string {
  const body = SEED_BODIES.find((b) => b.id === id);
  // A body missing from the seed is a fixture bug, not a runtime state the
  // real endpoint would ever return — fail loudly rather than render "—".
  if (!body) throw new Error(`Seed body ${id} not found`);
  return body.nameEn;
}

function complaintRef(id: string): {
  complaintPublicId: string;
  complaintTitle: string;
} {
  const complaint = findSeedComplaint(id);
  if (!complaint) throw new Error(`Seed complaint ${id} not found`);
  // publicId is non-null for every complaint this module references — none of
  // them are drafts, and a draft cannot reach the forwarding queue.
  return {
    complaintPublicId: complaint.publicId ?? "",
    complaintTitle: complaint.title,
  };
}

const EVENTS: ForwardingEvent[] = [
  {
    eventId: "fwd-001",
    complaintId: "cmp-005",
    ...complaintRef("cmp-005"),
    destinationBodyId: "gov-003",
    destinationNameEn: bodyName("gov-003"),
    state: "gave_up",
    attempts: 5,
    maxAttempts: 5,
    lastOutcome: "mailbox does not exist (550)",
    lastOutcomeKind: "address_rejected",
    queuedAt: ago(6 * HOUR),
    lastAttemptAt: ago(40 * MIN),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-002",
    complaintId: "cmp-001",
    ...complaintRef("cmp-001"),
    destinationBodyId: "gov-001",
    destinationNameEn: bodyName("gov-001"),
    state: "retrying",
    attempts: 2,
    maxAttempts: 5,
    lastOutcome: "connection timed out",
    lastOutcomeKind: "temporary_failure",
    queuedAt: ago(HOUR),
    lastAttemptAt: ago(5 * MIN),
    nextAttemptAt: ahead(15 * MIN),
  },
  {
    eventId: "fwd-003",
    complaintId: "cmp-014",
    ...complaintRef("cmp-014"),
    destinationBodyId: "gov-001",
    destinationNameEn: bodyName("gov-001"),
    state: "queued",
    attempts: 0,
    maxAttempts: 5,
    lastOutcome: null,
    lastOutcomeKind: null,
    // Deliberately the oldest queued row, so the queue reads as one that has
    // been sitting a while rather than uniformly fresh.
    queuedAt: ago(46 * MIN),
    lastAttemptAt: null,
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-004",
    complaintId: "cmp-011",
    ...complaintRef("cmp-011"),
    destinationBodyId: "gov-003",
    destinationNameEn: bodyName("gov-003"),
    state: "queued",
    attempts: 0,
    maxAttempts: 5,
    lastOutcome: null,
    lastOutcomeKind: null,
    queuedAt: ago(4 * MIN),
    lastAttemptAt: null,
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-005",
    complaintId: "cmp-004",
    ...complaintRef("cmp-004"),
    destinationBodyId: "gov-002",
    destinationNameEn: bodyName("gov-002"),
    state: "sent",
    attempts: 1,
    maxAttempts: 5,
    lastOutcome: "250 message accepted for delivery",
    lastOutcomeKind: "success",
    queuedAt: ago(2 * DAY),
    lastAttemptAt: ago(2 * DAY),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-006",
    complaintId: "cmp-010",
    ...complaintRef("cmp-010"),
    destinationBodyId: "gov-003",
    destinationNameEn: bodyName("gov-003"),
    state: "sent",
    attempts: 1,
    maxAttempts: 5,
    lastOutcome: "250 message accepted for delivery",
    lastOutcomeKind: "success",
    queuedAt: ago(DAY),
    lastAttemptAt: ago(DAY),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-007",
    complaintId: "cmp-012",
    ...complaintRef("cmp-012"),
    destinationBodyId: "gov-002",
    destinationNameEn: bodyName("gov-002"),
    state: "sent",
    attempts: 1,
    maxAttempts: 5,
    lastOutcome: "250 message accepted for delivery",
    lastOutcomeKind: "success",
    queuedAt: ago(3 * HOUR),
    lastAttemptAt: ago(3 * HOUR),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-008",
    complaintId: "cmp-002",
    ...complaintRef("cmp-002"),
    destinationBodyId: "gov-001",
    destinationNameEn: bodyName("gov-001"),
    state: "sending",
    attempts: 1,
    maxAttempts: 5,
    // No outcome yet — the attempt in flight has not resolved.
    lastOutcome: null,
    lastOutcomeKind: null,
    queuedAt: ago(2 * MIN),
    lastAttemptAt: ago(0),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-009",
    complaintId: "cmp-006",
    ...complaintRef("cmp-006"),
    destinationBodyId: "gov-004",
    destinationNameEn: bodyName("gov-004"),
    state: "cancelled",
    attempts: 3,
    maxAttempts: 5,
    lastOutcome: "mailbox does not exist (550)",
    lastOutcomeKind: "address_rejected",
    queuedAt: ago(5 * DAY),
    lastAttemptAt: ago(4 * DAY),
    nextAttemptAt: null,
  },
  {
    eventId: "fwd-010",
    complaintId: "cmp-008",
    ...complaintRef("cmp-008"),
    destinationBodyId: "gov-002",
    destinationNameEn: bodyName("gov-002"),
    state: "archived",
    attempts: 1,
    maxAttempts: 5,
    lastOutcome: "250 message accepted for delivery",
    lastOutcomeKind: "success",
    queuedAt: ago(30 * DAY),
    lastAttemptAt: ago(30 * DAY),
    nextAttemptAt: null,
  },
];

/** Which raw states each tab's `view` groups. Mirrors `VIEW_LABELS`. */
const VIEW_STATES: Record<ForwardingQueueView, ForwardingEvent["state"][]> = {
  needs_attention: ["gave_up"],
  in_flight: ["queued", "sending", "retrying"],
  recently_sent: ["sent"],
  // Cancelled joins archived rather than earning its own tab — both are
  // settled and neither takes any further action. See forwarding-queue.constants.ts.
  archived: ["archived", "cancelled"],
};

/**
 * Stands in for the endpoint: filters, searches, then pages — the order the
 * server will do it in, so the total agrees with the rows once it lands.
 */
export function listForwardingEventsFixture(
  params: ForwardingEventListParams,
): ForwardingEventListResult {
  const query = params.search.trim().toLowerCase();

  const filtered = EVENTS.filter((row) => {
    if (params.view && !VIEW_STATES[params.view].includes(row.state)) {
      return false;
    }
    if (params.state && row.state !== params.state) return false;
    if (
      query &&
      !row.complaintPublicId.toLowerCase().includes(query) &&
      !row.complaintTitle.toLowerCase().includes(query) &&
      !row.destinationNameEn.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  }).sort((a, b) => (a.queuedAt < b.queuedAt ? 1 : -1));

  const start = (params.page - 1) * params.pageSize;
  return {
    rows: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}
