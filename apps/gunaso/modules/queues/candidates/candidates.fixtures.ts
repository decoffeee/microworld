import { findSeedComplaint, seedPersonName } from "@/lib/fixtures";

import type {
  CandidateComplaintRef,
  DuplicateCandidate,
} from "./candidates.types";

/**
 * Dummy duplicate-candidate data. **Delete this file when the endpoint lands** —
 * see `candidates.api.ts`.
 *
 * Projected from the shared seed, not invented (CLAUDE.md → fixtures). Every
 * pair below is two real `SEED_COMPLAINTS` entries; nothing here is a complaint
 * that does not otherwise exist in the app.
 *
 * ## The Ward 6 water group
 *
 * `cmp-001`, `cmp-002` and `cmp-003` are the seed's one deliberately-grouped
 * incident (`DG-2083-02W5AT`). This file treats that group as the *outcome* of
 * candidate decisions a colleague already made or is still weighing — two pairs
 * from it are still `pending`, and one (`cmp-001` × `cmp-003`) was already
 * decided by a third colleague, which is the queue's "someone else got here
 * first" case (UC-009 flow, `Res -->|reviewed by someone else|`).
 *
 * ## Directional uniqueness — read this before adding a candidate
 *
 * A→B and B→A are **different rows** and both may legitimately be `pending` at
 * once — two colleagues can each propose the same two complaints from their own
 * side without either having seen the other's queue entry (`states.md`, note on
 * the `Candidate` diagram). This fixture does not exercise that case with a
 * literal reverse pair (it would render as two visually-identical cards, which
 * teaches the layout nothing) — but `candidates.hooks.ts` and the real endpoint
 * must not silently dedupe on `{complaintA, complaintB}` as an unordered set.
 *
 * ## In-memory decisions
 *
 * `acceptFixture` / `rejectFixture` mutate this module's own array so a decision
 * survives the query invalidation that follows it, for the length of the
 * browser session. A real endpoint persists the decision server-side instead;
 * this is fixture-only bookkeeping that disappears with this file.
 */

function ref(complaintId: string): CandidateComplaintRef {
  const complaint = findSeedComplaint(complaintId);
  if (!complaint) {
    // A fixture referencing a complaint id that does not exist in the shared
    // seed is a fixture bug, not a runtime state to render around — fail loudly
    // rather than ship a card with blank fields.
    throw new Error(`candidates.fixtures: no seed complaint "${complaintId}"`);
  }
  return {
    id: complaint.id,
    publicId: complaint.publicId,
    title: complaint.title,
    status: complaint.status,
    sourceChannel: complaint.sourceChannel,
    // The BS date, not the AD one — every date an operator reads in this app is
    // Bikram Sambat. A draft has no registration date at all.
    registeredAtLabel: complaint.registeredAt?.bs ?? null,
    ageDays: complaint.ageDays,
    groupCode: complaint.groupCode,
    // The staff summary is the better comparison text, but it is empty until
    // someone writes one — falling back to the intake description keeps the
    // modal from showing a blank column against a full one.
    summary: complaint.staffSummary || complaint.description,
  };
}

const CANDIDATES: DuplicateCandidate[] = [
  {
    id: "cand-001",
    complaintA: ref("cmp-001"),
    complaintB: ref("cmp-002"),
    matchFactors: ["similar_title", "same_district", "within_7_days"],
    score: 9,
    proposedBy: seedPersonName("r.shrestha"),
    proposedAtLabel: "today",
    decision: "pending",
    decidedBy: null,
    decidedAtLabel: null,
    decisionReason: null,
  },
  {
    id: "cand-002",
    complaintA: ref("cmp-002"),
    complaintB: ref("cmp-003"),
    matchFactors: ["same_district", "within_7_days"],
    score: 6,
    proposedBy: seedPersonName("b.thapa"),
    proposedAtLabel: "yesterday",
    decision: "pending",
    decidedBy: null,
    decidedAtLabel: null,
    decisionReason: null,
  },
  {
    id: "cand-003",
    complaintA: ref("cmp-001"),
    complaintB: ref("cmp-003"),
    matchFactors: ["same_district", "within_7_days"],
    score: 5,
    proposedBy: seedPersonName("b.thapa"),
    proposedAtLabel: "yesterday",
    // Already decided — this is the "a colleague got here first" case. The
    // queue must show S. Gurung's call, not re-ask the question.
    decision: "rejected",
    decidedBy: seedPersonName("s.gurung"),
    decidedAtLabel: "2 days ago",
    decisionReason:
      "Different fault — the tanker no-show is a delivery complaint, not the nine-day supply outage. Keeping separate.",
  },
  {
    id: "cand-004",
    // A draft in the queue, on purpose — any status may appear here, a draft
    // included (CLAUDE.md behavioural rules).
    complaintA: ref("cmp-016"),
    complaintB: ref("cmp-006"),
    matchFactors: ["same_category"],
    score: 4,
    proposedBy: seedPersonName("b.thapa"),
    proposedAtLabel: "today",
    decision: "pending",
    decidedBy: null,
    decidedAtLabel: null,
    decisionReason: null,
  },
  {
    id: "cand-005",
    // A weak, plausibly-wrong proposal — kept in the fixture deliberately so
    // the queue does not only ever show confident matches. The score is a
    // hint a colleague attached, not a claim this module endorses.
    complaintA: ref("cmp-004"),
    complaintB: ref("cmp-014"),
    matchFactors: ["within_7_days"],
    score: 3,
    proposedBy: seedPersonName("s.gurung"),
    proposedAtLabel: "3 days ago",
    decision: "pending",
    decidedBy: null,
    decidedAtLabel: null,
    decisionReason: null,
  },
];

/** Every candidate, newest proposal first — a queue is a work list, not a feed. */
export function listCandidatesFixture(): DuplicateCandidate[] {
  return CANDIDATES;
}

/**
 * Accept — links the pair. Returns the updated candidate; the two complaints
 * themselves are untouched by this fixture, matching the real act (accepting
 * creates or extends a duplicate group and a membership row — it does not
 * write to either complaint).
 */
export function acceptCandidateFixture(id: string): DuplicateCandidate {
  const candidate = findCandidateOrThrow(id);
  candidate.decision = "accepted";
  candidate.decidedBy = seedPersonName("r.shrestha");
  candidate.decidedAtLabel = "just now";
  candidate.decisionReason = null;
  return candidate;
}

/** Reject — dismisses the pairing with a reason. Terminal, like accept. */
export function rejectCandidateFixture(
  id: string,
  reason: string,
): DuplicateCandidate {
  const candidate = findCandidateOrThrow(id);
  candidate.decision = "rejected";
  candidate.decidedBy = seedPersonName("r.shrestha");
  candidate.decidedAtLabel = "just now";
  candidate.decisionReason = reason;
  return candidate;
}

function findCandidateOrThrow(id: string): DuplicateCandidate {
  const candidate = CANDIDATES.find((row) => row.id === id);
  if (!candidate) {
    throw new Error(`candidates.fixtures: no candidate "${id}"`);
  }
  return candidate;
}
