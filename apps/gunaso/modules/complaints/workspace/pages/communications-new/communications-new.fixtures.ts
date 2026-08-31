import { findSeedComplaint } from "@/lib/fixtures";

import type {
  FeedbackFormValues,
  FeedbackRecord,
  SupplementFormValues,
  SupplementRecord,
} from "./communications-new.types";

/**
 * Dummy data for the "Record a supplement / feedback" page, seeded against
 * the shared complaint fixtures. `communications-new.api.ts` is the only
 * importer — delete this file once `/api/v1/communications/...` is wired.
 *
 * Held in module-level state, the same pattern `workspace.fixtures.ts` and
 * the sibling `communications.fixtures.ts` use: mutations persist for the
 * session so a supplement or feedback record just created is still there on
 * refetch, but a reload starts over.
 *
 * `cmp-001` is seeded **with** a feedback record already recorded, and
 * `cmp-002` **without** one — the two fixtures a reviewer needs to reach both
 * of Form B's states: the empty capture form, and the refused-second-attempt
 * read-only view.
 */

let nextSupplementSeq = 100;
let nextFeedbackSeq = 100;

const FEEDBACK = new Map<string, FeedbackRecord>([
  [
    "cmp-001",
    {
      id: "feedback-1",
      complaintId: "cmp-001",
      satisfaction: 4,
      matterAddressed: true,
      comment: "Grateful for the update, though it took a while to hear back.",
      submittedAt: "2083-04-20",
      status: "recorded",
    },
  ],
]);

function requireSeed(complaintId: string) {
  const seed = findSeedComplaint(complaintId);
  if (!seed) throw new Error(`No complaint with the id ${complaintId}.`);
  return seed;
}

// ── Supplements ──────────────────────────────────────────────────────────

/**
 * `POST /api/v1/communications/complaints/{id}/supplements/`
 *
 * Every call mints a new record — this fixture, like the real endpoint it
 * stands in for, has no notion of "the same supplement again". Deduplicating
 * a double press is `communications-new.hooks.ts`'s job (disable-after-first-
 * press), not this layer's.
 */
export function createSupplementFixture(
  complaintId: string,
  values: SupplementFormValues,
): SupplementRecord {
  requireSeed(complaintId);
  nextSupplementSeq += 1;
  return {
    id: `supp-${nextSupplementSeq}`,
    complaintId,
    quotedText: values.quotedText,
    receivedAt: values.receivedAt,
    receivedChannel: values.receivedChannel,
    // Stands in for the server's own clock — always "now", never editable,
    // and never confused with `receivedAt` above.
    typedAt: "2083-04-23",
    typedBy: "r.shrestha",
  };
}

// ── Feedback ─────────────────────────────────────────────────────────────

/** `null` means "not yet recorded" — never render this the same as loading. */
export function getFeedbackFixture(complaintId: string): FeedbackRecord | null {
  requireSeed(complaintId);
  return FEEDBACK.get(complaintId) ?? null;
}

/**
 * `POST /api/v1/communications/complaints/{id}/feedback/`
 *
 * One feedback per complaint, ever. A second attempt is refused outright —
 * not merged into the first, not overwritten. The real endpoint is expected
 * to answer the same way (409 / a named error code); this fixture throws a
 * distinguishable error string so `communications-new.api.ts` can map it to
 * the same user-facing refusal either way.
 */
export function createFeedbackFixture(
  complaintId: string,
  values: FeedbackFormValues,
): FeedbackRecord {
  requireSeed(complaintId);
  if (FEEDBACK.has(complaintId)) {
    throw new Error("FEEDBACK_ALREADY_RECORDED");
  }
  nextFeedbackSeq += 1;
  const record: FeedbackRecord = {
    id: `feedback-${nextFeedbackSeq}`,
    complaintId,
    satisfaction: values.satisfaction,
    matterAddressed: values.matterAddressed === "yes",
    comment: values.comment,
    submittedAt: "2083-04-23",
    status: "submitted",
  };
  FEEDBACK.set(complaintId, record);
  return record;
}
