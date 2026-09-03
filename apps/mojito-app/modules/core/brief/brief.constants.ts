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
 * Each component renders its label as text while the target is `undefined` and
 * as a link the moment it is a string — the same pattern as `TERMS_HREF` in the
 * auth module. A link to a 404 is worse than a word, so a route that does not
 * exist stays `undefined` here and nothing else has to change when it lands.
 *
 * Stories and Watches exist now, so those two are live: every spine opens its
 * story, and the subject opens the watch the brief is about. The remaining four
 * are routes nobody has built.
 */
export const STORY_HREF: ((storyId: string) => string) | undefined = (
  storyId,
) => `/stories/${storyId}`;
export const WATCH_HREF: ((watchId: string) => string) | undefined = (
  watchId,
) => `/watches/${watchId}`;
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
