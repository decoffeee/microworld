import type {
  Channel,
  Polarity,
  SentimentTone,
  SignalKind,
  SourceKind,
} from "./media.types";

/**
 * The words the product uses for its own vocabulary.
 *
 * They live here rather than in a module because three surfaces say them and
 * they must say them identically: a signal called "Gone quiet" on the Brief and
 * "Quiet" in a story is two names for one thing, and the reader has to work out
 * that they are the same. One list, one wording.
 *
 * These are display strings only. The values they key off are the raw API
 * values, and nothing here decides anything.
 */

/** The four things the machine can notice on its own. */
export const SIGNAL_LABEL: Record<SignalKind, string> = {
  spike: "Spike",
  shift: "Shift",
  divergence: "Divergence",
  quiet: "Gone quiet",
};

/** Where an item came from. */
export const CHANNEL_LABEL: Record<Channel, string> = {
  press: "Press",
  broadcast: "Broadcast",
  social: "Social",
  forums: "Forums",
  newsletters: "Newsletters",
  blogs: "Blogs",
  video: "Video",
};

/** The order channels are offered and listed in, everywhere. */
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
 * What kind of outlet a source is.
 *
 * These four words are the whole basis of the independent count, so they are
 * printed beside a source rather than left implied — "syndicator" is why one
 * story appears fourteen times.
 */
export const SOURCE_KIND_LABEL: Record<SourceKind, string> = {
  original: "original",
  syndicator: "syndicator",
  aggregator: "aggregator",
  mirror: "mirror",
  social: "social",
};

/** One item's polarity, as a word. */
export const POLARITY_LABEL: Record<Polarity, string> = {
  negative: "Negative",
  neutral: "Neutral",
  positive: "Positive",
};

/** The order polarities are offered in: worst first, because that is what is read for. */
export const POLARITY_ORDER: Polarity[] = ["negative", "neutral", "positive"];

/** How a net sentiment reads, as a word. */
export const TONE_LABEL: Record<SentimentTone, string> = {
  negative: "Negative",
  mixed: "Mixed",
  neutral: "Neutral",
  positive: "Positive",
};
