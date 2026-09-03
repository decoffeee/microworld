import type { StatusToneMap } from "@peppermint/admin";

import { TONE_LABEL } from "@/modules/core/_shared/labels";
import type { SentimentTone } from "@/modules/core/_shared/media.types";

import type { StoryStatus } from "./stories.types";

/**
 * The story vocabulary.
 *
 * The status map feeds the badge, the column and the tabs, so a label and its
 * tone can only change in one place. Its keys are the raw API values.
 *
 * **The tones are `ink` and `gray`.** A story's status says how much it is
 * moving, which is not good or bad news — a closed positive story and a closed
 * negative one are equally closed. Red on this page means the *sentiment* is
 * negative, and it appears nowhere else.
 */
export const STORY_TONES = {
  live: {
    label: "Live",
    color: "ink",
    description: "Still collecting items and still moving.",
  },
  fading: {
    label: "Fading",
    color: "gray",
    description: "Still collecting, but the volume is falling away.",
  },
  closed: {
    label: "Closed",
    color: "gray",
    description: "Nothing new in days. Everything collected is kept.",
  },
} satisfies StatusToneMap<StoryStatus>;

export const TAB_STATUSES: StoryStatus[] = ["live", "fading", "closed"];

/** The tone filter's options, worst first — it is what the list is read for. */
export const TONE_OPTIONS: { value: SentimentTone; label: string }[] = [
  { value: "negative", label: TONE_LABEL.negative },
  { value: "mixed", label: TONE_LABEL.mixed },
  { value: "neutral", label: TONE_LABEL.neutral },
  { value: "positive", label: TONE_LABEL.positive },
];

/**
 * Loudest first.
 *
 * The opposite of the watches list, and for the opposite reason: a story list is
 * read to find what is happening now, not to look one up by name.
 */
export const DEFAULT_ORDERING = "-mentions_24h";

export const SEARCH_PLACEHOLDER = "Find a story…";

/** The shell's default claims "all fields", which is a claim it cannot verify. */
export const SEARCH_SCOPE_LABEL = "story names only";

/** Items per page on the story page. */
export const ITEMS_PAGE_SIZE = 25;

/** The list is read for minutes at a time; a minute of staleness is invisible. */
export const STALE_TIME_MS = 60_000;
