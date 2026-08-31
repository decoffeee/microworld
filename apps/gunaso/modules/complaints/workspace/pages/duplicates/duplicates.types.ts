/**
 * The Duplicates tab's data contract.
 *
 * No backend contract exists yet for `duplicates` (`docs/backend/` has nothing
 * for this domain) — these shapes are the frontend's proposal, read against
 * the wireframe (`workspace-duplicates.html`) and the candidate queue's own
 * proposal (`modules/queues/candidates/candidates.types.ts`), not invented
 * wholesale. When a real contract lands, run `/sync-api gunaso duplicates` and
 * reconcile — only `duplicates.api.ts` has to move with it.
 *
 * ## The one rule every shape here answers to
 *
 * Grouping records that two complaints describe the same incident. It NEVER
 * merges them and NEVER deletes either one — both keep their own Complaint
 * ID, complainant, attachments, timeline and tracking credential. Nothing
 * below is named "merge" and nothing is named "delete".
 */

/** `"closed"` only ever changes in the administrator console — never from this tab. */
export type GroupLifecycleStatus = "active" | "closed";

/** The group a complaint belongs to, summarised for this tab — not the group console's own detail view. */
export interface DuplicateGroupSummary {
  code: string;
  title: string;
  memberCount: number;
  status: GroupLifecycleStatus;
}

/**
 * A currently-linked row (Table 1 — "Currently linked with this complaint").
 *
 * **Keyed on `membershipId`, never on `complaintId`.** A complaint may be
 * unlinked and, later, linked again — and re-linking always mints a brand new
 * membership id rather than reviving the old one (`duplicates.fixtures.ts`).
 * Any client-side state this page keeps about a row (a pending-unlink flag, a
 * row being highlighted while its mutation is in flight) must key off
 * `membershipId`. Keying off `complaintId` would let a freshly re-linked
 * membership silently inherit state left over from a membership that no
 * longer exists.
 */
export interface DuplicateMembership {
  membershipId: string;
  complaintId: string;
  publicId: string | null;
  title: string;
}

export type MembershipEventKind = "linked" | "unlinked";

/**
 * One append-only row of Table 2 — "Everything that ever happened to this
 * membership".
 *
 * A row here is never removed and never rewritten. Unlinking a membership
 * *adds* an `"unlinked"` event; it does not delete the `"linked"` event that
 * came before it. That is the entire reason a membership keeps existing, in
 * this table, after it stops being a current member of Table 1 — showing only
 * Table 1 would make an unlink read as a deletion, and nothing on this screen
 * is ever deleted.
 */
export interface MembershipEvent {
  id: string;
  membershipId: string;
  kind: MembershipEventKind;
  complaintId: string;
  publicId: string | null;
  title: string;
  /** Pre-formatted, e.g. `"04-19"` — never re-derived client-side. */
  atLabel: string;
  /** `null` only where the API genuinely has no actor to report; every operator act carries a name. */
  actor: string | null;
  /** The unlink reason. `null` for every `"linked"` event — a link needs no reason, an unlink always does. */
  reason: string | null;
}

/**
 * Why the suggestion engine proposed this complaint. Evidence a colleague or
 * the system attached to the proposal, not a verdict this module endorses —
 * mirrors `candidates.types.ts`'s `MatchFactor`, kept as a separate local type
 * because the two modules are independent seams (`docs/backend/` has no
 * shared contract yet to unify them against).
 */
export type MatchFactor =
  "similar_title" | "same_district" | "same_category" | "within_7_days";

/**
 * A candidate the suggestion engine surfaced for this complaint.
 *
 * **Never a complaint that already carries an active group membership** —
 * enforced by `duplicates.fixtures.ts`'s filter, not only by this comment. A
 * complaint that is already grouped has nothing left for this list to offer;
 * the operator reaches it, if at all, through "Search existing groups"
 * instead.
 */
export interface SuggestedMatch {
  complaintId: string;
  publicId: string | null;
  title: string;
  matchFactors: MatchFactor[];
  /** The proposer's or the engine's confidence, 0–10. A hint, not a claim. */
  score: number;
}

/** One row of a "Search existing groups" result. */
export interface GroupSearchResult {
  code: string;
  title: string;
  memberCount: number;
  status: GroupLifecycleStatus;
}

export interface UnlinkMembershipVariables {
  membershipId: string;
  reason: string;
}

export interface QueueCandidateVariables {
  complaintId: string;
  suggestedComplaintId: string;
}
