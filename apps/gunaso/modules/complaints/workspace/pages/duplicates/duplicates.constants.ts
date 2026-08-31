import type { MatchFactor } from "./duplicates.types";

/**
 * How each match factor reads in a chip. Lower-case, fragment-style — these
 * sit next to each other in a row (`similar title` · `same district`), not as
 * standalone sentences. Mirrors `candidates.constants.ts`'s own labels so the
 * vocabulary reads the same wherever a duplicate match is explained.
 */
export const MATCH_FACTOR_LABELS: Record<MatchFactor, string> = {
  similar_title: "similar title",
  same_district: "same district",
  same_category: "same category",
  within_7_days: "within 7 days",
};

/** Matches `openReasonConfirmModal`'s own floor — one named constant so the two never drift. */
export const MINIMUM_UNLINK_REASON_LENGTH = 10;

export const GROUP_SEARCH_PLACEHOLDER = "title or group code…";

export const GROUP_SEARCH_CAPTION =
  "The only way to find the third report of an incident that is already grouped.";

export const SUGGESTIONS_CAPTION =
  "Requested explicitly, never on typing. Suggestions never include a complaint that is already in a group.";

/** The empty state for a complaint that has never been linked to anything — a fact, not an error. */
export const NO_GROUP_COPY =
  "This complaint is in no group. Nothing here has ever been linked to another report.";

/**
 * The screen-level explainer, repeated in the operator's own words. This is
 * the one tab in the app where "unlink" being mistaken for "delete" would be
 * catastrophic, so the rule is stated once more, plainly, at the bottom of
 * the page — see `duplicates.types.ts` for the same rule governing the shapes.
 */
export const GROUPING_EXPLAINER =
  "Grouping records that two complaints describe the same incident. It never merges them and never deletes either one: both keep their own Complaint ID, complainant, attachments, timeline and tracking credential.";
