import type { BriefRange } from "./brief.types";

/**
 * The window the board is served for. The other two ranges are drawn as
 * disabled controls until the API can compute them — see `RANGE_OPTIONS`.
 */
export const DEFAULT_RANGE: BriefRange = "30d";

export const RANGE_OPTIONS: { value: BriefRange; label: string }[] = [
  { value: "30d", label: "30D" },
  { value: "7d", label: "7D" },
  { value: "24h", label: "24H" },
];

/** Why two of the three range pills do nothing yet. */
export const RANGE_DISABLED_REASON = "Ranges arrive with the API";

/**
 * Where the board's links go.
 *
 * All `undefined` on purpose: the routes do not exist yet, and a link to a 404
 * is worse than a word. Each component renders its label as text while the
 * target is `undefined` and as a link the moment it is a string — the same
 * pattern as `TERMS_HREF` in the auth module. Set them here when the routes
 * land; nothing else changes.
 */
export const STORY_HREF: ((storyId: string) => string) | undefined = undefined;
export const ASSESSMENT_HREF: string | undefined = undefined;
export const SOURCES_HREF: string | undefined = undefined;
export const METHOD_HREF: string | undefined = undefined;
export const COVERAGE_HREF: string | undefined = undefined;

/**
 * How each kind of signal names itself. Words first; the glyph only supports.
 *
 * Re-exported from `_shared/labels.ts` rather than declared here: Stories names
 * the same four things, and one signal called "Gone quiet" on the board and
 * "Quiet" in a story is two names the reader has to reconcile.
 */
export { SIGNAL_LABEL } from "@/modules/core/_shared/labels";

/** The request-failed state's one sentence. */
export const BOARD_FAILURE = "Couldn't compile the brief.";

/** The empty state's orientation. */
export const BOARD_EMPTY =
  "No stories yet for this watch. The brief fills in as the first items arrive.";

/** The board is read for minutes; a minute of staleness is inside the freshness line. */
export const STALE_TIME_MS = 60_000;
