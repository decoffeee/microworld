import type { MatchFactor } from "./candidates.types";

/**
 * How each match factor reads in a chip. Lower-case, fragment-style — these sit
 * next to each other in a row (`similar title` · `same district`), not as
 * standalone sentences.
 */
export const MATCH_FACTOR_LABELS: Record<MatchFactor, string> = {
  similar_title: "similar title",
  same_district: "same district",
  same_category: "same category",
  within_7_days: "within 7 days",
};

/** Matches `openReasonConfirmModal`'s own floor — kept as one named constant so the two never drift. */
export const REJECT_REASON_MIN_LENGTH = 10;
