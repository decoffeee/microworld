import type { StatusToneMap } from "@peppermint/admin";

import type { Channel } from "@/modules/core/_shared/media.types";

import type {
  CaseMode,
  QueryMode,
  WatchFormValues,
  WatchKind,
  WatchStatus,
} from "./watches.types";

/**
 * The watch vocabulary — every word and colour the module uses, written once.
 *
 * The status map feeds the badge, the column, the filter picker and the tabs, so
 * a label and its tone can only change in one place. Its keys are the raw API
 * values, not frontend slugs.
 *
 * **The tones are `ink` and `gray`, never red.** Red in this product means
 * negative or urgent; a paused watch is neither, it is a decision someone made.
 * The one place red appears in this module is a health number that is bad news,
 * and it says so in words beside the colour.
 */
export const WATCH_TONES = {
  active: {
    label: "Active",
    color: "ink",
    description: "Collecting on every run.",
  },
  paused: {
    label: "Paused",
    color: "gray",
    description: "Collection stopped. Everything already collected stays.",
  },
  archived: {
    label: "Archived",
    color: "gray",
    description: "Put away. Restore it from the Archived tab.",
  },
} satisfies StatusToneMap<WatchStatus>;

/** The three tabs after "All", in the order a watch moves through them. */
export const TAB_STATUSES: WatchStatus[] = ["active", "paused", "archived"];

export const KIND_LABELS: Record<WatchKind, string> = {
  subject: "Standing subject",
  event: "Event window",
};

export const QUERY_MODE_LABELS: Record<QueryMode, string> = {
  keyword: "Keyword",
  boolean: "Boolean",
};

export const CASE_MODE_LABELS: Record<CaseMode, string> = {
  off: "Off",
  match: "Match case",
  hybrid: "Hybrid",
};

/**
 * What each case mode does, in the operator's words.
 *
 * Hybrid is the one that needs saying: it is the mode that makes an acronym
 * watchable without dragging in the ordinary word it collides with.
 */
export const CASE_MODE_HINTS: Record<CaseMode, string> = {
  off: "Capitals are ignored. NADA and nada are the same word.",
  match: "Every letter must match the case you typed.",
  hybrid: "Only the capitals you typed must match — NADA without every *nada*.",
};

/** The seven channels a watch can collect from, in the order they are offered. */
export const CHANNEL_LABELS: Record<Channel, string> = {
  press: "Press",
  broadcast: "Broadcast",
  social: "Social",
  forums: "Forums",
  newsletters: "Newsletters",
  blogs: "Blogs",
  video: "Video",
};

export const CHANNEL_ORDER: Channel[] = [
  "press",
  "broadcast",
  "social",
  "forums",
  "newsletters",
  "blogs",
  "video",
];

/**
 * The languages and countries the collector supports, most-used first inside an
 * otherwise alphabetical list.
 *
 * Both are optional on a watch, and both mean "any" when left empty — which is
 * the right default: a narrowed scope that nobody chose is the quietest way to
 * miss half a story.
 */
export const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "ne", label: "Nepali" },
  { value: "hi", label: "Hindi" },
  { value: "ar", label: "Arabic" },
  { value: "de", label: "German" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "pt", label: "Portuguese" },
  { value: "ru", label: "Russian" },
  { value: "zh", label: "Chinese" },
];

export const COUNTRY_OPTIONS = [
  { value: "NP", label: "Nepal" },
  { value: "IN", label: "India" },
  { value: "GB", label: "United Kingdom" },
  { value: "US", label: "United States" },
  { value: "AE", label: "United Arab Emirates" },
  { value: "AU", label: "Australia" },
  { value: "CA", label: "Canada" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "SG", label: "Singapore" },
];

/** The operators the boolean box accepts, listed under the field. */
export const BOOLEAN_OPERATORS =
  'AND · OR · NOT · ( ) · "phrase" · * · NEAR/n · title: · source:';

/**
 * A new watch, before the operator types anything.
 *
 * `press` and `social` are pre-selected because a watch with no channel collects
 * nothing, and those two are what almost every watch wants. `caseMode: off` is
 * the mode that surprises nobody.
 */
export const EMPTY_WATCH_FORM: WatchFormValues = {
  name: "",
  kind: "subject",
  windowFrom: null,
  windowTo: null,
  entityIds: [],
  queryMode: "keyword",
  all: [],
  any: [],
  none: [],
  boolean: "",
  caseMode: "off",
  channels: ["press", "social"],
  languages: [],
  countries: [],
};

/**
 * Where the view page's one outward link goes.
 *
 * `undefined` on purpose: the coverage page does not exist yet, and a link to a
 * 404 is worse than a word. `MaybeLink` renders the label as text until this is
 * a string — the same pattern as the Brief's `*_HREF` constants.
 */
export const COVERAGE_HREF: string | undefined = undefined;

export const SEARCH_PLACEHOLDER = "Find a watch…";

/**
 * What search actually covers. The shell's default claims "all fields", which is
 * a claim it cannot verify and a false one here.
 */
export const SEARCH_SCOPE_LABEL = "the watch name and its query terms";

/** Past this, an active watch that has not collected is worth a red word. */
export const QUIET_AFTER_HOURS = 24;

/** How long a watch list stays fresh. Watches change by the day, not the minute. */
export const STALE_TIME_MS = 60_000;

/** The options list for the picker is short on purpose — it is a lookup, not a browse. */
export const ENTITY_SEARCH_LIMIT = 10;

/** Below this the entity lookup does not fire; two letters match everything. */
export const ENTITY_SEARCH_MIN = 2;
