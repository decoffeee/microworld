/**
 * The Communications tab's data contract.
 *
 * Four independent feeds live under one tab: internal notes, public
 * responses, supplements (what the complainant added, transcribed by staff)
 * and feedback (one per complaint, ever). None of them share a status
 * vocabulary, and the module leans on that — a chip or an action list built
 * from the wrong feed's rules is exactly the bug this file is trying to make
 * impossible to write by accident.
 */

/** `draft → active → revised → soft_deleted`. Never skips a step. */
export type NoteStatus = "draft" | "active" | "revised" | "soft_deleted";

/**
 * `draft → pending_publish → published → revised → archived`.
 *
 * **`published` is reachable only from `pending_publish`.** There is no
 * publish-from-draft shortcut — the two-step exists so a second set of eyes
 * reviews the wording before it can reach the complainant. Offered actions
 * are always derived from this field, never hard-coded per row.
 */
export type ResponseStatus =
  "draft" | "pending_publish" | "published" | "revised" | "archived";

/** `submitted → recorded → analyzed → archived`. Strictly forward, one step at a time. */
export type FeedbackStatus = "submitted" | "recorded" | "analyzed" | "archived";

/** How a supplement is read by moderation. Set by an administrator elsewhere — never here. */
export type ModerationDecision = "pending" | "visible" | "hidden";

/** Staff-only. The complainant never sees these, at any status. */
export interface InternalNote {
  id: string;
  complaintId: string;
  body: string;
  author: string;
  /** Already formatted by the API — `"today 09:12"`, `"yesterday"`. */
  writtenAt: string;
  status: NoteStatus;
  /** How many times this note's text has been revised since it went active. */
  revisionCount: number;
}

/**
 * A message the complainant may read — **may**, not **does**: see
 * `isPubliclyVisible`.
 *
 * `status` and `isPubliclyVisible` are deliberately two separate fields.
 * `status` is the response's own lifecycle and only ever moves forward.
 * `isPubliclyVisible` is a second, orthogonal axis that an administrator's
 * moderation act (hide / reject / restore) can move independently — this tab
 * has no controls for that act, only the read.
 *
 * A response can therefore be `status: "published"` and
 * `isPubliclyVisible: false` at the same time: it was published, and an
 * administrator has since withdrawn it from view. That combination is not a
 * bug state — it is the exact case this tab exists to render correctly.
 */
export interface PublicResponse {
  id: string;
  complaintId: string;
  title: string;
  body: string;
  author: string;
  /** Already formatted, e.g. `"2083-04-20"`. `null` while still a draft. */
  publishedAt: string | null;
  status: ResponseStatus;
  /** THE VISIBILITY AXIS. Bind every visibility chip to this, never to `status`. */
  isPubliclyVisible: boolean;
}

/**
 * What the complainant added, transcribed by a staff member from a call, a
 * counter visit, an email, or a letter — never typed by the complainant
 * directly, because there is no complainant-facing portal in this release.
 */
export interface Supplement {
  id: string;
  complaintId: string;
  /** The complainant's words, as transcribed. */
  quotedText: string;
  /** When the complainant actually reported it, not when it was typed. */
  receivedAt: string;
  receivedChannel: "phone" | "counter" | "email" | "post";
  /** When staff entered it into the record. */
  typedAt: string;
  typedBy: string;
  moderationDecision: ModerationDecision;
}

/**
 * One complaint, one feedback record, ever. `null` in the workspace state
 * means "not yet recorded" — not "loading" and not "deleted"; nothing here
 * is ever deleted.
 */
export interface Feedback {
  id: string;
  complaintId: string;
  body: string;
  submittedAt: string;
  status: FeedbackStatus;
}

/** Values the note composer modal collects. No reason field — see UC note in the wireframe. */
export interface NoteFormValues extends Record<string, unknown> {
  body: string;
}

/** Values the response composer modal collects, for both compose and correct. */
export interface ResponseFormValues extends Record<string, unknown> {
  title: string;
  body: string;
}
