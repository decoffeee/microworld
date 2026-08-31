import type { ComplaintStatus, SourceChannel } from "@/modules/core/registry";

/**
 * The duplicate-candidate queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so these
 * shapes are the frontend's proposal, derived from the documented candidate
 * lifecycle in `.references/ux-flows/diagrams/uc-009-duplicates/states.md` and
 * the queue wireframe (`queue-candidates.html`), not invented. When the real
 * contract arrives, run `/sync-api gunaso duplicates` and reconcile this file
 * against it — `candidates.api.ts` is the only other place that has to move.
 */

/**
 * Why two complaints were proposed as the same incident.
 *
 * These travel *with the proposal* — they are the colleague's evidence, not a
 * system verdict. A card may show any subset, including none.
 */
export type MatchFactor =
  "similar_title" | "same_district" | "same_category" | "within_7_days";

/**
 * Mirrors the candidate state diagram exactly: `pending → accepted | rejected`,
 * both terminal. Nothing in this module transitions a candidate back to
 * `pending` — see `states.md`.
 */
export type CandidateDecision = "pending" | "accepted" | "rejected";

/**
 * The slice of a complaint a candidate card needs to render its side.
 *
 * Still not a complaint detail view — it is the set of fields two records can
 * be *compared on* when deciding whether they are one incident. The card shows
 * the first four; the rest exist for the comparison modal, which is the only
 * place a person weighs them field against field.
 *
 * `status` is whatever the complaint's real lifecycle status is **right now**;
 * a candidate makes no claim about it, which is why `ComplaintStatus` (the
 * full eleven-state union, including `draft`) is used unchanged rather than a
 * narrower "linkable statuses" type. Any status may appear here.
 */
export interface CandidateComplaintRef {
  id: string;
  /** `null` for a draft — no public ID has been minted yet. */
  publicId: string | null;
  title: string;
  status: ComplaintStatus;
  /** How the complaint arrived. Two channels for one incident is common, not suspicious. */
  sourceChannel: SourceChannel;
  /** Pre-formatted BS date, or `null` for a draft that was never registered. */
  registeredAtLabel: string | null;
  /** Days open. The pair's gap is evidence; a wide one argues against a link. */
  ageDays: number;
  /**
   * The duplicate group this complaint is already in, if any.
   *
   * The single most decision-relevant field in the comparison: linking into an
   * existing group is a different act from starting one, and a pair already
   * sharing a group is a proposal that has effectively been decided.
   */
  groupCode: string | null;
  /** The staff summary, falling back to the intake description. Never empty. */
  summary: string;
}

/**
 * One proposed pair, awaiting or carrying a decision.
 *
 * `complaintA` / `complaintB` are ordered as the proposer entered them, not
 * alphabetically or by id — the pairing is directional (see `candidates.hooks.ts`),
 * and re-sorting the pair here would erase which complaint the colleague was
 * looking at when they queued the match.
 */
export interface DuplicateCandidate {
  id: string;
  complaintA: CandidateComplaintRef;
  complaintB: CandidateComplaintRef;
  /** Evidence the proposer attached. May be empty — a manual queue needs none. */
  matchFactors: MatchFactor[];
  /**
   * The proposer's confidence, 0–10. A hint that travelled with the proposal,
   * **not a system verdict** — see the module-level note in `candidates.tsx`.
   * Two people may legitimately disagree with it.
   */
  score: number;
  proposedBy: string;
  /** Pre-formatted — `"today"`, `"yesterday"`, or a BS date. Never re-derived client-side. */
  proposedAtLabel: string;
  decision: CandidateDecision;
  /** `null` while `decision === "pending"`. */
  decidedBy: string | null;
  decidedAtLabel: string | null;
  /** `null` unless `decision === "rejected"` — a reason is required only there. */
  decisionReason: string | null;
}

/**
 * One comparable field, already resolved to the two strings it renders.
 *
 * Module-level rather than modal-level: `candidates.utils.ts` derives these and
 * both the card's preview and the comparison table read them.
 */
export interface ComparisonRow {
  label: string;
  a: string;
  b: string;
  /**
   * Whether the two sides agreeing is *evidence*, and whether they do.
   *
   * `null` for every field where agreement means nothing — two complaints
   * arriving by phone is a coincidence, not a duplicate. Marking those would
   * manufacture evidence the proposer never claimed.
   */
  same: boolean | null;
  /** A derived aside for the row, e.g. how far apart the two registrations are. */
  note?: string;
}

export interface RejectCandidateVariables {
  id: string;
  reason: string;
}
