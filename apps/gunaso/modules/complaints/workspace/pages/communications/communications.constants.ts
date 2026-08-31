import type {
  FeedbackStatus,
  NoteStatus,
  ResponseStatus,
} from "./communications.types";

/**
 * Copy and lifecycle tables for the four feeds.
 *
 * Every "offered action" list here is derived from the current status, never
 * hard-coded per screen — see CLAUDE.md's rule that actions come from state,
 * not from the enum.
 */

export const NOTE_STATUS_LABEL: Record<NoteStatus, string> = {
  draft: "draft — not yet active",
  active: "active",
  revised: "revised",
  soft_deleted: "removed",
};

export const RESPONSE_STATUS_LABEL: Record<ResponseStatus, string> = {
  draft: "draft",
  pending_publish: "pending publish",
  published: "published",
  revised: "revised",
  archived: "archived",
};

export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  submitted: "submitted",
  recorded: "recorded",
  analyzed: "analyzed",
  archived: "archived",
};

/** What each response status may become next — never a lookup on the enum's declaration order. */
export const RESPONSE_ACTIONS: Record<
  ResponseStatus,
  Array<"ready" | "publish" | "returnToDraft" | "correct" | "archive">
> = {
  draft: ["ready"],
  pending_publish: ["publish", "returnToDraft"],
  // Correcting the wording after publication moves the response to `revised`
  // — it does not touch visibility, which is the whole point of keeping the
  // two axes separate.
  published: ["correct", "archive"],
  revised: ["correct", "archive"],
  archived: [],
};

export const NOTE_MIN_LENGTH = 3;
export const RESPONSE_TITLE_MIN_LENGTH = 3;
export const RESPONSE_BODY_MIN_LENGTH = 10;

/**
 * Every empty state below is a different fact. Sharing one "Nothing here yet"
 * across the four feeds would erase the distinction the wireframe insists on
 * — a supplement queue with nothing in it is not the same fact as a
 * complaint that has never had feedback recorded against it.
 */
export const EMPTY_COPY = {
  notes: "No internal notes yet. Staff notes never leave this record.",
  responses: "Nothing has been published or drafted for the complainant yet.",
  supplements:
    "Nothing transcribed yet. Anything the complainant adds by phone, at the counter, by email or by post is recorded here.",
  feedback: "Nothing recorded yet.",
} as const;

/**
 * There is no complainant-facing portal in this release. Publishing a
 * response, marking a note active, or recording a supplement sends no
 * message to anyone — everything the complainant learns still travels by
 * phone, counter, email, or post, on the operator's own initiative.
 */
export const NO_PORTAL_NOTICE =
  "There is no complainant-facing portal in this release. Everything on the public side arrives by telephone, at the counter, by email or by post, and is typed here with the date it was actually received. Publishing sends no message to anyone.";
