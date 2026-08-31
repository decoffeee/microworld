import { SEED_COMPLAINTS } from "@/lib/fixtures";

import type {
  UnclassifiedComplaint,
  UnclassifiedListParams,
  UnclassifiedListResult,
} from "./unclassified.types";

/**
 * Dummy unclassified-queue data. **Delete this file when the endpoint lands** —
 * see `unclassified.api.ts`.
 *
 * Projected from the shared seed, not invented (CLAUDE.md → fixtures). The
 * membership rule mirrors what the real endpoint would filter server-side:
 *
 * - `classificationId === null` — nothing has classified it yet.
 * - `status !== "draft"` — a draft was never registered, so it was never
 *   admitted to this queue in the first place. It is not "waiting"; it does
 *   not exist yet from the registrar's point of view.
 *
 * Both conditions happen to coincide with `status === "registered"` in the
 * current seed, but the filter is written on `classificationId`, not
 * `status` — a complaint stuck mid-classification (`under_classification`
 * with no `classificationId` written yet, e.g. a browser closed mid-form)
 * belongs here too, and the real endpoint is expected to key off the same
 * field.
 */
const ROWS: UnclassifiedComplaint[] = SEED_COMPLAINTS.filter(
  (complaint) =>
    complaint.classificationId === null && complaint.status !== "draft",
)
  .map((complaint): UnclassifiedComplaint => {
    // Narrowed by the filter above: a non-draft complaint always carries a
    // public ID and a registration date (SEED_COMPLAINTS never contradicts
    // that pairing), so the non-null assertions here restate an invariant of
    // the seed rather than papering over a gap in it.
    return {
      id: complaint.id,
      publicId: complaint.publicId!,
      title: complaint.title,
      status: complaint.status,
      registeredAtBs: complaint.registeredAt!.bs,
      registeredAtAd: complaint.registeredAt!.ad,
      ageDays: complaint.ageDays,
    };
  })
  // Oldest first — the queue is a work list, not a feed (UC-004). The registry
  // is newest-first because it answers "what came in"; this queue answers
  // "what has waited longest," which is the opposite sort for a reason.
  .sort((a, b) => b.ageDays - a.ageDays);

/**
 * Stands in for the endpoint: search, then page — in that order, which is the
 * order the server will do it in.
 */
export function listUnclassifiedFixture(
  params: UnclassifiedListParams,
): UnclassifiedListResult {
  const query = params.search.trim().toLowerCase();

  const filtered = query
    ? ROWS.filter(
        (row) =>
          row.title.toLowerCase().includes(query) ||
          row.publicId.toLowerCase().includes(query),
      )
    : ROWS;

  const start = (params.page - 1) * params.pageSize;
  return {
    rows: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}
