import { findSeedComplaint } from "@/lib/fixtures";

import { maskContact } from "./notification-queue.utils";
import type {
  NotificationChannel,
  NotificationEvent,
  NotificationEventListParams,
  NotificationEventListResult,
  NotificationPurpose,
  NotificationQueueSummary,
  NotificationState,
} from "./notification-queue.types";

/**
 * Dummy notification-queue data. **Delete this file when the endpoints
 * land** — see `notification-queue.api.ts`.
 *
 * Projected from the shared seed's complaint identities (CLAUDE.md →
 * fixtures) — a complaint referenced here is always one `SEED_COMPLAINTS`
 * actually has, so `Complaint` links never dangle. Contact addresses are
 * **not** in the shared seed (no module before this one has needed a
 * complainant's raw address), so the twelve raw addresses/numbers below are
 * this file's own fabrication — masked immediately through `maskContact`,
 * the same function the real endpoint's response is documented to have
 * already applied server-side. Nothing downstream of this file ever sees the
 * raw value; it exists only long enough to be masked, which is the point.
 */

interface SeedEvent {
  id: string;
  complaintId: string;
  purpose: NotificationPurpose;
  channel: NotificationChannel;
  /** Raw address/number — masked below before it ever reaches a row. */
  rawTo: string;
  state: NotificationState;
  /** How long ago the request was made, in minutes. Drives `requestedAt`. */
  minutesAgo: number;
}

const NOW = Date.now();

/**
 * Twelve requests spanning every state, including the one that fails on
 * arrival because there is no SMS gateway (UC-012). Oldest queued item is
 * 12 minutes old on purpose — the summary tile's "12 min" is computed from
 * this same row, not a separately hand-typed number, so the two can never
 * drift apart the way two independently-authored figures could.
 */
const SEED_EVENTS: SeedEvent[] = [
  {
    id: "ntf-001",
    complaintId: "cmp-001",
    purpose: "public_response_available",
    channel: "email",
    rawTo: "ram.thapa@example.com",
    state: "queued",
    minutesAgo: 12,
  },
  {
    id: "ntf-002",
    complaintId: "cmp-002",
    purpose: "registration_acknowledgement",
    channel: "email",
    rawTo: "sita.gurung@example.com",
    state: "queued",
    minutesAgo: 10,
  },
  {
    id: "ntf-003",
    complaintId: "cmp-010",
    purpose: "tracking_instructions",
    channel: "email",
    rawTo: "bikash.rai@example.com",
    state: "queued",
    minutesAgo: 7,
  },
  {
    id: "ntf-004",
    complaintId: "cmp-011",
    purpose: "registration_acknowledgement",
    channel: "email",
    rawTo: "anita.shrestha@example.com",
    state: "queued",
    minutesAgo: 3,
  },
  {
    id: "ntf-005",
    complaintId: "cmp-003",
    purpose: "public_status_change",
    channel: "email",
    rawTo: "prakash.k@example.com",
    state: "sending",
    minutesAgo: 0,
  },
  {
    id: "ntf-006",
    complaintId: "cmp-009",
    purpose: "public_status_change",
    channel: "sms",
    rawTo: "9841012345",
    state: "sms_not_implemented",
    minutesAgo: 60,
  },
  {
    id: "ntf-007",
    complaintId: "cmp-004",
    purpose: "public_response_available",
    channel: "email",
    rawTo: "bina.karki@example.org",
    state: "retrying",
    minutesAgo: 120,
  },
  {
    id: "ntf-008",
    complaintId: "cmp-006",
    purpose: "public_status_change",
    channel: "email",
    rawTo: "district.office@example.gov.np",
    state: "retrying",
    minutesAgo: 300,
  },
  {
    id: "ntf-009",
    complaintId: "cmp-005",
    purpose: "public_response_available",
    channel: "email",
    rawTo: "kamala.bista@example.com",
    state: "permanent_failure",
    minutesAgo: 1_440,
  },
  {
    id: "ntf-010",
    complaintId: "cmp-007",
    purpose: "public_response_available",
    channel: "email",
    rawTo: "suman.lama@example.com",
    state: "sent",
    minutesAgo: 1_500,
  },
  {
    id: "ntf-011",
    complaintId: "cmp-008",
    purpose: "public_status_change",
    channel: "email",
    rawTo: "deepa.tamang@example.com",
    state: "sent",
    minutesAgo: 2_900,
  },
  {
    id: "ntf-012",
    complaintId: "cmp-014",
    purpose: "tracking_instructions",
    channel: "email",
    rawTo: "gopal.magar@example.com",
    state: "sent",
    minutesAgo: 4_200,
  },
];

const ROWS: NotificationEvent[] = SEED_EVENTS.map(
  (event): NotificationEvent => {
    const complaint = findSeedComplaint(event.complaintId);
    if (!complaint || !complaint.publicId) {
      // A fixture referencing a draft or a nonexistent id is the fixture file's
      // own bug, not something to paper over with a fallback string — fail
      // loudly at module load rather than shipping a row that links nowhere.
      throw new Error(
        `notification-queue.fixtures: "${event.complaintId}" is not a registered seed complaint`,
      );
    }

    return {
      id: event.id,
      complaintId: complaint.id,
      complaintPublicId: complaint.publicId,
      purpose: event.purpose,
      channel: event.channel,
      to: maskContact(event.channel, event.rawTo),
      state: event.state,
      requestedAt: new Date(NOW - event.minutesAgo * 60_000).toISOString(),
    };
  },
)
  // Newest request first — an operator working the queue cares about what
  // just came in and what has waited longest, both of which read fastest
  // from a stable, recency-led order.
  .sort(
    (a, b) =>
      new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime(),
  );

/** Stands in for the endpoint: search, then page — in that order. */
export function listNotificationEventsFixture(
  params: NotificationEventListParams,
): NotificationEventListResult {
  const query = params.search.trim().toLowerCase();

  let filtered = query
    ? ROWS.filter((row) => row.complaintPublicId.toLowerCase().includes(query))
    : ROWS;

  if (params.state) {
    filtered = filtered.filter((row) => row.state === params.state);
  }

  const start = (params.page - 1) * params.pageSize;
  return {
    rows: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}

/**
 * The three-tile summary. `queuedCount` and `oldestWaitingMinutes` are
 * derived live from `ROWS` so the tiles can never disagree with the table
 * beneath them; `sentThisWeek` and `failedThisWeek` describe a week of
 * history this fixture's twelve rows do not fully contain, so they are
 * plausible standalone figures the way a real aggregate endpoint's would be.
 */
export function getNotificationSummaryFixture(): NotificationQueueSummary {
  const queued = ROWS.filter((row) => row.state === "queued");
  const oldestWaitingMinutes = queued.length
    ? Math.round(
        Math.max(
          ...queued.map(
            (row) => (NOW - new Date(row.requestedAt).getTime()) / 60_000,
          ),
        ),
      )
    : null;

  return {
    queuedCount: queued.length,
    oldestWaitingMinutes,
    sentThisWeek: 31,
    failedThisWeek: 1,
  };
}
