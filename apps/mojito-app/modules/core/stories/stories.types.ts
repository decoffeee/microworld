import type {
  Channel,
  DayVolume,
  Polarity,
  SentimentSplit,
  SentimentTone,
  SignalKind,
  SourceKind,
} from "@/modules/core/_shared/media.types";

/**
 * The Stories contract.
 *
 * A **story** is one real-world event, not one URL. That is the whole idea: the
 * incumbent reports in *mentions* — a count of documents — and a wire story
 * carried by fourteen syndicators reads as fourteen things happening. Grouping
 * the documents under the event they are about is what makes every figure below
 * mean something, and it is why `items` and `independentItems` are always shown
 * together and never one without the other.
 *
 * No backend contract exists for Mojito, so these shapes are the frontend's
 * **proposal**, recorded as such in `docs/api-contracts/stories.md`. When the
 * real contract arrives, run `/sync-api mojito-app stories` and reconcile this
 * file against it — `stories.api.ts` is the only other place that has to move.
 */

/**
 * Machine-derived from velocity and last-seen — never set by a person.
 *
 * A story does not get closed by hand: it stops moving, and the machine says so.
 * The one thing a person may change is its name.
 */
export type StoryStatus = "live" | "fading" | "closed";

/** One row of the list. A plain interface — the shells constrain `T extends object`. */
export interface Story {
  id: string;
  name: string;
  watchId: string;
  watchName: string;
  status: StoryStatus;
  tone: SentimentTone;
  split: SentimentSplit;
  mentions24h: number;
  /** Change against the previous 24h, in percent. */
  velocityPct: number;
  /** Twelve two-hourly points over the last 24h, oldest first. */
  spark: number[];
  items: number;
  /** Items from original sources only — the honest count. */
  independentItems: number;
  sources: number;
  /** Deduplicated audience. `null` when no source in the story reports one. */
  reach: number | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

/**
 * Press against social on one clock.
 *
 * The comparison the whole product is built to make: a story the press has
 * moved on from and social has not is a different problem from one nobody has
 * picked up, and a single sentiment number cannot tell them apart.
 */
export interface StoryDivergence {
  press: number[];
  social: number[];
  /** Labels for the first and last sample. */
  from: string;
  to: string;
  /** The machine's one-sentence reading, rendered verbatim. */
  reading: string;
}

export interface StorySourceRow {
  id: string;
  name: string;
  kind: SourceKind;
  items: number;
  split: SentimentSplit;
  reach: number | null;
}

export interface StorySignal {
  kind: SignalKind;
  at: string;
  headline: string;
}

export interface StoryDetail extends Story {
  net: { value: number; deltaPoints: number; deltaDays: number };
  /** The story's lifetime, capped at thirty days, oldest first. */
  daily: DayVolume[];
  divergence: StoryDivergence;
  /** Top eight by items. */
  topSources: StorySourceRow[];
  /** "40 items are syndications of 12 originals" — the honesty line. */
  originals: number;
  signals: StorySignal[];
  /** Audit counts for the items heading. */
  overrides: number;
  hidden: number;
}

/** One document under a story. */
export interface StoryItem {
  id: string;
  storyId: string;
  title: string;
  url: string;
  excerpt: string;
  sourceId: string;
  sourceName: string;
  sourceKind: SourceKind;
  channel: Channel;
  /** ISO 639-1. */
  language: string;
  publishedAt: string;
  collectedAt: string;
  reach: number | null;
  /** −1…+1, the machine's own score. */
  score: number;
  /** The machine's call. */
  polarity: Polarity;
  /**
   * A human's correction of it, kept beside the machine's rather than replacing
   * it. Truth over tidiness: the row says who disagreed and when.
   */
  override: { polarity: Polarity; by: string; at: string } | null;
  hidden: boolean;
  /** Other items the machine thinks are the same thing. */
  similarCount: number;
  /** The item this one is a copy of, if it is one. */
  duplicateOf: string | null;
}

export interface StoryListParams {
  page: number;
  pageSize: number;
  search: string;
  ordering: string;
  status?: StoryStatus;
  tone?: SentimentTone;
  watch?: string;
}

export interface StoryListResult {
  rows: Story[];
  total: number;
}

export interface StoryItemsParams {
  storyId: string;
  page: number;
  pageSize: number;
  channel?: Channel;
  polarity?: Polarity;
  includeHidden: boolean;
}

export interface StoryItemsResult {
  rows: StoryItem[];
  total: number;
  /** How many are hidden, whether or not this page includes them. */
  hiddenTotal: number;
}
