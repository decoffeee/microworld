import { seedPersonName } from "@/lib/fixtures";

import type { HistoryFeedEvent, HistoryFeeds } from "./history.types";

/**
 * Dummy data for the merged history — `cmp-010` and the featured complaint
 * (`cmp-001`).
 *
 * Delete this file when the eight endpoints in `history.api.ts` are wired; that
 * file is the only importer. Every array below is written **already in the
 * order its real endpoint would return it** — that ordering is the fixture's
 * entire point, not an incidental detail, since it is what lets
 * `history.utils.ts` prove it never re-sorts a feed that shouldn't be.
 *
 * ~20 events total, spread across all eight raw feeds; two carry a before →
 * after diff (the field- and classification-revision rows) and several carry a
 * reason.
 */

const R_SHRESTHA = seedPersonName("r.shrestha");
const B_THAPA = seedPersonName("b.thapa");

/** `GET /api/v1/complaints/{id}/timeline/` — oldest-first, see `history.api.ts`. */
const TIMELINE: HistoryFeedEvent[] = [
  {
    id: "tl-1",
    source: "registry",
    timestampIso: "2026-04-18T14:50:00",
    timestamp: "04-18 14:50",
    summary: "Created as a draft",
    actor: R_SHRESTHA,
  },
  {
    id: "tl-2",
    source: "registry",
    timestampIso: "2026-04-18T14:55:00",
    timestamp: "04-18 14:55",
    summary: "Registered — public ID minted, tracking credential issued",
    actor: R_SHRESTHA,
  },
];

/** `GET /complaints/{id}/status-history/` — oldest-first, see `history.api.ts`. */
const STATUS_HISTORY: HistoryFeedEvent[] = [
  {
    id: "sh-1",
    source: "registry",
    timestampIso: "2026-04-18T14:55:00",
    timestamp: "04-18 14:55",
    summary: "Status set to registered",
    actor: R_SHRESTHA,
  },
  {
    id: "sh-2",
    source: "registry",
    timestampIso: "2026-04-21T10:31:00",
    timestamp: "04-21 10:31",
    summary: "Status changed to under classification",
    actor: R_SHRESTHA,
  },
  {
    id: "sh-3",
    source: "registry",
    timestampIso: "2026-04-21T11:20:00",
    timestamp: "04-21 11:20",
    summary: "Status changed to ready to forward",
    actor: R_SHRESTHA,
    detail: "reason: classification complete, handoff target identified",
  },
];

/**
 * `GET /complaints/{id}/revisions/` — **newest-first**, see `history.api.ts`.
 * Index 0 is the most recent revision, not the earliest — do not reverse this.
 */
const FIELD_REVISIONS: HistoryFeedEvent[] = [
  {
    id: "fr-1",
    source: "registry",
    timestampIso: "2026-04-21T09:02:00",
    timestamp: "04-21 09:02",
    summary: "Staff summary updated",
    actor: R_SHRESTHA,
    detail:
      'was: "Awaiting ward confirmation" → now: "Verified by telephone with the ward office on 4 Bhadra"',
  },
  {
    id: "fr-2",
    source: "registry",
    timestampIso: "2026-04-19T08:15:00",
    timestamp: "04-19 08:15",
    summary: "Staff summary updated",
    actor: R_SHRESTHA,
    detail: 'was: "" → now: "Awaiting ward confirmation"',
  },
];

/**
 * `GET /classifications/complaints/{id}/revisions/` — **newest-first**, same
 * family as `FIELD_REVISIONS` and the same trap.
 */
const CLASSIFICATION_REVISIONS: HistoryFeedEvent[] = [
  {
    id: "cr-1",
    source: "classification",
    timestampIso: "2026-04-21T10:31:00",
    timestamp: "04-21 10:31",
    summary: "Reclassified: Water and sanitation / Piped supply interruption",
    actor: R_SHRESTHA,
    detail:
      "was: Water and sanitation / General → now: Water and sanitation / Piped supply interruption",
  },
  {
    id: "cr-2",
    source: "classification",
    timestampIso: "2026-04-19T09:15:00",
    timestamp: "04-19 09:15",
    summary: "Classified: Water and sanitation / General",
    actor: B_THAPA,
  },
];

/** `GET /duplicates/groups/{id}/events/` — oldest-first. */
const DUPLICATE_EVENTS: HistoryFeedEvent[] = [
  {
    id: "de-1",
    source: "duplicates",
    timestampIso: "2026-04-19T09:10:00",
    timestamp: "04-19 09:10",
    summary: "Flagged as a possible duplicate candidate",
    actor: B_THAPA,
  },
  {
    id: "de-2",
    source: "duplicates",
    timestampIso: "2026-04-19T09:40:00",
    timestamp: "04-19 09:40",
    summary: "Linked into group DG-2083-02W5AT",
    actor: B_THAPA,
  },
];

/** `GET /communications/complaints/{id}/timeline/` — oldest-first. */
const COMMUNICATIONS_TIMELINE: HistoryFeedEvent[] = [
  {
    id: "ct-1",
    source: "communications",
    timestampIso: "2026-04-18T15:10:00",
    timestamp: "04-18 15:10",
    summary: "Acknowledgement sent to complainant",
    actor: R_SHRESTHA,
  },
  {
    id: "ct-2",
    source: "communications",
    timestampIso: "2026-04-20T15:50:00",
    timestamp: "04-20 15:50",
    summary: "Public response drafted",
    actor: B_THAPA,
  },
  {
    id: "ct-3",
    source: "communications",
    timestampIso: "2026-04-20T16:12:00",
    timestamp: "04-20 16:12",
    summary: "Public response published",
    actor: B_THAPA,
  },
];

/**
 * `GET /forwarding/complaints/{id}/log/` — oldest-first, and the one feed that
 * carries two `HistorySource`s. See `fetchForwardingLog` in `history.api.ts`
 * for why a handoff and the notification it triggers share one endpoint.
 */
const FORWARDING_LOG: HistoryFeedEvent[] = [
  {
    id: "fl-1",
    source: "forwarding",
    timestampIso: "2026-04-21T11:00:00",
    timestamp: "04-21 11:00",
    summary: "Forwarding queued to Dept. of Water Supply",
    actor: R_SHRESTHA,
  },
  {
    id: "fl-2",
    source: "notifications",
    timestampIso: "2026-04-21T11:02:00",
    timestamp: "04-21 11:02",
    summary: "Notification email queued for Dept. of Water Supply",
    actor: R_SHRESTHA,
  },
  {
    id: "fl-3",
    source: "notifications",
    timestampIso: "2026-04-21T11:05:00",
    timestamp: "04-21 11:05",
    summary: "Notification email delivered",
    actor: R_SHRESTHA,
  },
  {
    id: "fl-4",
    source: "forwarding",
    timestampIso: "2026-04-21T11:26:00",
    timestamp: "04-21 11:26",
    summary: "Handoff to Dept. of Water Supply confirmed and queued",
    actor: R_SHRESTHA,
    detail: "reason: responsible body for piped supply in this ward",
  },
];

/** `GET /attachments/complaints/{id}/attachment-audit/` — oldest-first. */
const ATTACHMENT_AUDIT: HistoryFeedEvent[] = [
  {
    id: "aa-1",
    source: "attachments",
    timestampIso: "2026-04-21T11:04:00",
    timestamp: "04-21 11:04",
    summary: "ward-office-letter.pdf uploaded and quarantined",
    actor: R_SHRESTHA,
  },
  {
    id: "aa-2",
    source: "attachments",
    timestampIso: "2026-04-21T11:06:00",
    timestamp: "04-21 11:06",
    summary: "ward-office-letter.pdf cleared by malware scan",
    actor: R_SHRESTHA,
  },
];

// ── cmp-010, the worked example ──────────────────────────────────────────
// One consistent story across all eight feeds: registered on 04-22,
// classified on 04-23, forwarded on 04-23 and delivered on 04-24, with the
// files and the public response hanging off the same days. Ordering follows
// the same rules as the feeds above — oldest-first everywhere except the two
// revision feeds, which are newest-first.

const CMP_010_TIMELINE: HistoryFeedEvent[] = [
  {
    id: "tl-10-1",
    source: "registry",
    timestampIso: "2026-08-06T11:14:00",
    timestamp: "08-06 11:14",
    summary: "Created from a phone call",
    actor: R_SHRESTHA,
  },
  {
    id: "tl-10-2",
    source: "registry",
    timestampIso: "2026-08-06T11:22:00",
    timestamp: "08-06 11:22",
    summary: "Registered — public ID minted, tracking credential issued",
    actor: R_SHRESTHA,
  },
  {
    id: "tl-10-3",
    source: "classification",
    timestampIso: "2026-08-07T09:05:00",
    timestamp: "08-07 09:05",
    summary: "Classified — health services, ward health post",
    actor: R_SHRESTHA,
  },
  {
    id: "tl-10-4",
    source: "forwarding",
    timestampIso: "2026-08-08T10:12:00",
    timestamp: "08-08 10:12",
    summary: "Handed off to the District Health Office, Kathmandu",
    actor: B_THAPA,
  },
];

const CMP_010_STATUS_HISTORY: HistoryFeedEvent[] = [
  {
    id: "sh-10-1",
    source: "registry",
    timestampIso: "2026-08-06T11:22:00",
    timestamp: "08-06 11:22",
    summary: "Status set to registered",
    actor: R_SHRESTHA,
  },
  {
    id: "sh-10-2",
    source: "classification",
    timestampIso: "2026-08-07T09:05:00",
    timestamp: "08-07 09:05",
    summary: "Status changed to under classification",
    actor: R_SHRESTHA,
  },
  {
    id: "sh-10-3",
    source: "forwarding",
    timestampIso: "2026-08-07T16:40:00",
    timestamp: "08-07 16:40",
    summary: "Status changed to ready to forward",
    actor: B_THAPA,
  },
  {
    id: "sh-10-4",
    source: "forwarding",
    timestampIso: "2026-08-08T10:12:00",
    timestamp: "08-08 10:12",
    summary: "Status changed to forwarded",
    actor: B_THAPA,
    detail: "set by delivery, not by hand",
  },
];

/** Newest-first — the trap. Index 0 is the most recent revision. */
const CMP_010_FIELD_REVISIONS: HistoryFeedEvent[] = [
  {
    id: "fr-10-1",
    source: "registry",
    timestampIso: "2026-08-07T09:02:00",
    timestamp: "08-07 09:02",
    summary: "Staff summary written",
    actor: R_SHRESTHA,
    detail: "was: — → now: third report of an unannounced closure since Jestha",
  },
];

/** Newest-first, same as above. */
const CMP_010_CLASSIFICATION_REVISIONS: HistoryFeedEvent[] = [
  {
    id: "cr-10-2",
    source: "classification",
    timestampIso: "2026-08-07T15:20:00",
    timestamp: "08-07 15:20",
    summary: "Priority changed",
    actor: B_THAPA,
    detail:
      "was: medium → now: high — reason: third closure reported this season",
  },
  {
    id: "cr-10-1",
    source: "classification",
    timestampIso: "2026-08-07T09:05:00",
    timestamp: "08-07 09:05",
    summary: "Classification assigned",
    actor: R_SHRESTHA,
    detail: "was: unclassified → now: health services / ward health post",
  },
];

const CMP_010_COMMUNICATIONS_TIMELINE: HistoryFeedEvent[] = [
  {
    id: "ct-10-1",
    source: "communications",
    timestampIso: "2026-08-07T09:30:00",
    timestamp: "08-07 09:30",
    summary: "Internal note written",
    actor: R_SHRESTHA,
  },
  {
    id: "ct-10-2",
    source: "communications",
    timestampIso: "2026-08-08T14:02:00",
    timestamp: "08-08 14:02",
    summary: "Public response published",
    actor: B_THAPA,
  },
  {
    id: "ct-10-3",
    source: "communications",
    timestampIso: "2026-08-08T16:45:00",
    timestamp: "08-08 16:45",
    summary: "Supplement recorded from the complainant",
    actor: R_SHRESTHA,
  },
  {
    id: "ct-10-4",
    source: "communications",
    timestampIso: "2026-08-09T09:18:00",
    timestamp: "08-09 09:18",
    summary: "Feedback received on the handling of this complaint",
    actor: R_SHRESTHA,
  },
];

const CMP_010_FORWARDING_LOG: HistoryFeedEvent[] = [
  {
    id: "fl-10-1",
    source: "forwarding",
    timestampIso: "2026-08-07T16:40:00",
    timestamp: "08-07 16:40",
    summary: "Handoff to the District Health Office marked ready",
    actor: B_THAPA,
  },
  {
    id: "fl-10-2",
    source: "forwarding",
    timestampIso: "2026-08-08T10:05:00",
    timestamp: "08-08 10:05",
    summary: "Handoff confirmed and queued",
    actor: B_THAPA,
    detail: "reason: responsible body for ward health posts",
  },
  {
    id: "fl-10-3",
    source: "notifications",
    timestampIso: "2026-08-08T10:06:00",
    timestamp: "08-08 10:06",
    summary: "Referral email queued for dho.ktm@mohp.gov.np",
    actor: B_THAPA,
  },
  {
    id: "fl-10-4",
    source: "notifications",
    timestampIso: "2026-08-08T10:12:00",
    timestamp: "08-08 10:12",
    summary: "Referral email accepted by the receiving mail server",
    actor: B_THAPA,
    detail: "accepted for delivery — not a statement that anyone has read it",
  },
];

const CMP_010_ATTACHMENT_AUDIT: HistoryFeedEvent[] = [
  {
    id: "aa-10-1",
    source: "attachments",
    timestampIso: "2026-08-06T11:26:00",
    timestamp: "08-06 11:26",
    summary: "स्वास्थ्य-चौकी-सूचना.jpg cleared by inspection",
    actor: R_SHRESTHA,
  },
  {
    id: "aa-10-2",
    source: "attachments",
    timestampIso: "2026-08-07T12:31:00",
    timestamp: "08-07 12:31",
    summary: "opening-hours-notice.png held",
    actor: B_THAPA,
    detail: "reason: inspection flagged the file and the hold was upheld",
  },
];

const FEEDS_BY_COMPLAINT: Record<string, HistoryFeeds> = {
  "cmp-010": {
    timeline: CMP_010_TIMELINE,
    statusHistory: CMP_010_STATUS_HISTORY,
    fieldRevisions: CMP_010_FIELD_REVISIONS,
    classificationRevisions: CMP_010_CLASSIFICATION_REVISIONS,
    // Never linked to another complaint — an empty feed is a real answer here,
    // not a gap waiting to be filled.
    duplicateEvents: [],
    communicationsTimeline: CMP_010_COMMUNICATIONS_TIMELINE,
    forwardingLog: CMP_010_FORWARDING_LOG,
    attachmentAudit: CMP_010_ATTACHMENT_AUDIT,
  },
  "cmp-001": {
    timeline: TIMELINE,
    statusHistory: STATUS_HISTORY,
    fieldRevisions: FIELD_REVISIONS,
    classificationRevisions: CLASSIFICATION_REVISIONS,
    duplicateEvents: DUPLICATE_EVENTS,
    communicationsTimeline: COMMUNICATIONS_TIMELINE,
    forwardingLog: FORWARDING_LOG,
    attachmentAudit: ATTACHMENT_AUDIT,
  },
};

/**
 * Every complaint other than the featured one gets empty feeds — a real,
 * expected state (the empty-state contract lives in `history.tsx`), not a
 * fixture gap.
 */
const EMPTY_FEEDS: HistoryFeeds = {
  timeline: [],
  statusHistory: [],
  fieldRevisions: [],
  classificationRevisions: [],
  duplicateEvents: [],
  communicationsTimeline: [],
  forwardingLog: [],
  attachmentAudit: [],
};

export function getHistoryFeedFixture(
  id: string,
  feed: keyof HistoryFeeds,
): HistoryFeedEvent[] {
  return (FEEDS_BY_COMPLAINT[id] ?? EMPTY_FEEDS)[feed];
}
