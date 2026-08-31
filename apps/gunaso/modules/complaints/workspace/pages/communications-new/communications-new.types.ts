/**
 * The "Record a supplement / feedback" page's own data contract.
 *
 * Deliberately **not** imported from the sibling `pages/communications/`
 * module, even though the two describe overlapping backend resources (a
 * supplement, a feedback record). A sibling agent builds that tab
 * concurrently against the same file tree; sharing types across an
 * in-progress boundary invites a merge race neither side can see. When both
 * land, reconciling `Supplement`/`Feedback` here against
 * `communications.types.ts` there is a follow-up the orchestrator owns —
 * this file is written to make that reconciliation a rename, not a rewrite
 * (same field names, same shapes).
 *
 * No backend contract exists for gunaso yet (`docs/backend/` has no
 * `communications` digest), so these shapes are this page's proposal,
 * derived from `.references/ux-flows/wireframes/supplement-new.html`
 * (UC-008) — not invented. When the contract lands, run
 * `/sync-api gunaso communications` and reconcile; `communications-new.api.ts`
 * is the only other file that has to move.
 */

/**
 * How a supplement reached the office.
 *
 * `"portal"` is deliberately absent from this union, not merely unlisted in
 * the UI — there is no complainant-facing portal in this release, so the
 * type itself cannot represent a portal-sourced supplement.
 */
export type SupplementChannel = "phone" | "walk_in" | "email" | "post";

/**
 * What the complainant added, transcribed by staff — never typed by the
 * complainant directly. The record this page's first form creates.
 */
export interface SupplementRecord {
  id: string;
  complaintId: string;
  /** The complainant's words, exactly as given — never filtered here. */
  quotedText: string;
  /**
   * When the complainant actually told the office, in `YYYY-MM-DD` (AD).
   * **Not** when staff typed it — see `typedAt` for that instant. This is
   * the field the record is filed and sorted under.
   */
  receivedAt: string;
  receivedChannel: SupplementChannel;
  /** When staff entered it into the record — never shown as the primary date. */
  typedAt: string;
  typedBy: string;
}

/**
 * `submitted → recorded → analyzed → archived`. Strictly forward, one step
 * at a time. This page only ever produces `submitted`; the later steps
 * belong to moderation/analysis screens this page does not own.
 */
export type FeedbackStatus = "submitted" | "recorded" | "analyzed" | "archived";

/**
 * One complaint, one feedback record, ever. `null` (see
 * `.hooks.ts` → `useExistingFeedback`) means "not yet recorded" — never
 * "loading" and never "deleted", because nothing here is ever deleted.
 *
 * **This record is immutable from the moment it exists.** No field of it is
 * ever writable again, by anyone, including an administrator — see the
 * warning in `components/feedback-form`.
 */
export interface FeedbackRecord {
  id: string;
  complaintId: string;
  /** 1–5. */
  satisfaction: number;
  /** Whether the complainant considers the matter addressed. Never derived from `status`. */
  matterAddressed: boolean;
  /** Optional at capture — may be empty, never `null` (a plain field, not a tri-state). */
  comment: string;
  submittedAt: string;
  status: FeedbackStatus;
}

/**
 * Form A's values.
 *
 * The index signature lives here and on `FeedbackFormValues` below, and
 * nowhere else in this file — `FormWrapper` constrains its generic to
 * `Record<string, unknown>`, so only the form-value aliases carry one; the
 * domain records above must not (CLAUDE.md → Anti-Patterns; see
 * `registry.types.ts` for the same split).
 */
export interface SupplementFormValues extends Record<string, unknown> {
  receivedChannel: SupplementChannel;
  /** `YYYY-MM-DD`, AD — defaults to today but is meant to be changed. */
  receivedAt: string;
  quotedText: string;
}

/**
 * Form B's values.
 *
 * `matterAddressed` is a string union with an empty default rather than a
 * boolean, so "not yet answered" is representable and the schema can refuse
 * to submit it — a boolean would have to default to `true` or `false` and
 * silently pick an answer nobody gave.
 */
export interface FeedbackFormValues extends Record<string, unknown> {
  satisfaction: number;
  matterAddressed: "yes" | "no" | "";
  comment: string;
}
