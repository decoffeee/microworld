import type { SentimentSplit, SentimentTone } from "./media.types";

/**
 * The two readings every surface takes off a sentiment split.
 *
 * They live here rather than in a module because a story must not read
 * "negative" on the Brief and "mixed" in the Stories list. One rule, one place.
 */

/**
 * Both poles this strong at once is disagreement, not a middle. A 45/10/45
 * split has a net of zero and is nothing like a 10/80/10.
 */
const MIXED_FLOOR = 30;

/** Inside ±10 points the split is level; a smaller lead is noise. */
const NET_EDGE = 10;

/** Net share in points: positive minus negative. */
export function netOf(split: SentimentSplit): number {
  return split.positive - split.negative;
}

/** How a split reads, in one word. */
export function toneOf(split: SentimentSplit): SentimentTone {
  if (split.negative >= MIXED_FLOOR && split.positive >= MIXED_FLOOR) {
    return "mixed";
  }
  const net = netOf(split);
  if (net <= -NET_EDGE) return "negative";
  if (net >= NET_EDGE) return "positive";
  return "neutral";
}
