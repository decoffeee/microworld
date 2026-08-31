/**
 * The supplements queue's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so this
 * shape is the frontend's proposal, projected from the shared fixture seed
 * rather than invented — see `supplements-queue.fixtures.ts`. When the real
 * contract arrives, run `/sync-api gunaso supplements-queue` and reconcile this
 * file against it; `supplements-queue.api.ts` is the only other place that has
 * to move.
 *
 * This is a **staff read**, not the moderation console. It carries exactly
 * what UC-008/UC-021 need to render a transcribed message and its provenance —
 * nothing a decision (approve, hide, a stated reason) would need, because that
 * decision does not happen here. See `supplements-queue.tsx` for the module
 * doc that spells out why.
 */

/**
 * How the complainant's message reached the office. `"portal"` is deliberately
 * absent — the complainant has no interface (UC-008); every supplement is a
 * staff member transcribing a phone call, a counter visit, an email, or a
 * letter.
 */
export type SupplementChannel = "phone" | "walk_in" | "email" | "postal";

/**
 * One instant, Bikram Sambat leading. A local shape rather than an import from
 * `@/lib/fixtures` — only a module's `.fixtures.ts` may reach into the shared
 * seed (CLAUDE.md → fixtures), and this type is read by the component too.
 */
export interface SupplementDateStamp {
  /** Bikram Sambat, `YYYY-MM-DD`. */
  bs: string;
  /** The same instant, Gregorian. */
  ad: string;
}

/**
 * One supplement awaiting a moderation decision.
 *
 * **`receivedAt` and `typedAt` are two different instants, both kept.** A
 * clerk transcribing a week of phone calls on Friday must not produce five
 * records that all look like Friday — the queue sorts and is read by
 * `receivedAt`; `typedAt` is provenance, not the primary date (UC-008).
 */
export interface SupplementQueueItem {
  /** Supplement id. Not surfaced in the UI — this queue links to the complaint. */
  id: string;
  /** Internal id of the complaint this supplement was added to. Builds the link. */
  complaintId: string;
  /** The dictation-safe public identifier, e.g. `GN-2083-4KX92MB7QD`. */
  complaintPublicId: string;
  /** The transcription, verbatim. Never trimmed, softened, or filtered. */
  text: string;
  channel: SupplementChannel;
  /** When the complainant actually said this — the queue's sort key. */
  receivedAt: SupplementDateStamp;
  /** When staff finished typing it up. Metadata, shown but never sorted on. */
  typedAt: SupplementDateStamp;
  /** Display name of the staff member who transcribed it. */
  typedBy: string;
}
