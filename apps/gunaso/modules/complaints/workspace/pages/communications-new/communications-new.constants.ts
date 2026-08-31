import type {
  FeedbackStatus,
  SupplementChannel,
} from "./communications-new.types";

/**
 * Copy and option data for both forms on this page.
 *
 * Every "offered action" list in this module family is derived from state,
 * never hard-coded per screen (CLAUDE.md) — the constant lists below are the
 * exception that proves the rule: there is no lifecycle to derive a channel
 * or a satisfaction score *from*, so they are plain enumerations instead.
 */

/**
 * The segmented control's data, Portal included and disabled.
 *
 * The wireframe is explicit: Portal must be **shown as unavailable with a
 * reason**, not omitted. An absent option reads as "we forgot it"; a
 * disabled option with a caption reads as "we know, and here is why" — see
 * `PORTAL_UNAVAILABLE_NOTE` below, rendered directly under the control.
 */
export const SUPPLEMENT_CHANNEL_DATA: Array<{
  value: SupplementChannel | "portal";
  label: string;
  disabled?: boolean;
}> = [
  { value: "phone", label: "Phone" },
  { value: "walk_in", label: "Walk-in" },
  { value: "email", label: "Email" },
  { value: "post", label: "Post" },
  { value: "portal", label: "Portal", disabled: true },
];

export const PORTAL_UNAVAILABLE_NOTE =
  "There is no portal in this release, so it is not offered.";

export const RECEIVED_AT_CAPTION =
  "This is the date the record will be filed and sorted under.";

export const QUOTED_TEXT_CAPTION = "Type it as given.";

export const VERBATIM_NOTE =
  "Transcribe verbatim, including complaints about this office. Nothing is filtered, trimmed or corrected here; hiding something is a separate, recorded decision an administrator makes.";

export const DOUBLE_SUBMIT_NOTE =
  "Submitting twice creates two records — the button disables after the first press.";

export const SATISFACTION_MIN = 1;
export const SATISFACTION_MAX = 5;

export const MATTER_ADDRESSED_DATA = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export const FEEDBACK_IMMUTABILITY_WARNING =
  "Feedback can never be edited by anyone, ever — not by you, not by an administrator, not in the database. Read it back to them before you record it. One record per complaint; a second attempt is refused rather than merged.";

export const FEEDBACK_STATUS_NEUTRAL_NOTE =
  "Recording feedback does not change the complaint's status. Five stars closes nothing.";

/** Shown in place of Form B once a feedback record already exists. */
export const FEEDBACK_ALREADY_RECORDED_NOTE =
  "Feedback has already been recorded for this complaint. It cannot be edited, replaced, or recorded again — this is a read-only view of what was captured.";

export const FEEDBACK_STATUS_LABEL: Record<FeedbackStatus, string> = {
  submitted: "submitted",
  recorded: "recorded",
  analyzed: "analyzed",
  archived: "archived",
};
