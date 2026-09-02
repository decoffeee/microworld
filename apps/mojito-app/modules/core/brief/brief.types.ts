/**
 * The Brief's data contract.
 *
 * No backend contract exists for Mojito yet (`docs/backend/` has no brief
 * domain), so these shapes are the frontend's **proposal** rather than a digest
 * of `/sync-api`. They are recorded as such in `docs/api-contracts/brief.md`.
 * When the real contract arrives, run `/sync-api mojito-app brief` and reconcile
 * this file against it — `brief.api.ts` is the only other place that has to move.
 *
 * One rule shaped every type here: the API owns the numbers and the frontend
 * owns their presentation. Nothing below is pre-formatted text; a `14.2M` is a
 * `number` until `brief.utils.ts` renders it.
 */

/** The window the board is computed over. Only `30d` is served today. */
export type BriefRange = "30d" | "7d" | "24h";

/** How a story's net sentiment reads. Decides which ink its marks wear. */
export type SentimentTone = "negative" | "positive" | "mixed" | "neutral";

/** The four things the machine can notice on its own. */
export type SignalKind = "spike" | "shift" | "divergence" | "quiet";

/** What kind of outlet a source is — the classification behind "independent". */
export type SourceKind =
  "original" | "syndicator" | "aggregator" | "mirror" | "social";

/** Shares of items by polarity, in percent. The three sum to 100. */
export interface SentimentSplit {
  negative: number;
  neutral: number;
  positive: number;
}

/** When the board was assembled and out of what. */
export interface BriefMeta {
  /** The watch the brief is about, in the operator's words. */
  subject: string;
  /** ISO timestamp of the edition. */
  editionAt: string;
  /** ISO timestamp the newest item was collected at. */
  collectedTo: string;
  /** ISO timestamp the brief was compiled at. */
  compiledAt: string;
  /** Items in the window, before deduplication by source. */
  items: number;
  /** Items from original sources only — the honest count. */
  independentItems: number;
  /** Sources that were expected to deliver and did not. */
  sourcesMissing: number;
}

/** The figure the board leads with. */
export interface NetSentiment {
  /** Net share, positive minus negative, in points. */
  value: number;
  /** Movement in points over `deltaDays`. Negative is down. */
  deltaPoints: number;
  deltaDays: number;
  /** One sentence on why, in the operator's words. */
  reason: string;
  /** Daily net sentiment over the window, oldest first. */
  series: number[];
  /** Axis labels the API has already bucketed, one per `series` tick shown. */
  ticks: { index: number; label: string }[];
  /** The one event worth marking on the line, if any. */
  annotation: { index: number; label: string } | null;
}

/** The signal the analyst should read before anything else. */
export interface SignalSummary {
  kind: SignalKind;
  headline: string;
  reading: string;
  storyId: string;
  /** Press and social net sentiment for the story, sampled on the same clock. */
  press: number[];
  social: number[];
  /** Labels for the first and last sample. */
  from: string;
  to: string;
}

/** One story in one line. */
export interface StorySummary {
  id: string;
  name: string;
  split: SentimentSplit;
  tone: SentimentTone;
  mentions24h: number;
  /** Change in 24h mentions against the previous 24h, in percent. */
  velocityPct: number;
  /** Two-hourly mentions over the last 24h, oldest first. */
  spark: number[];
}

/** How a stat tile's number should be rendered. */
export type StatFormat = "compact" | "count" | "percent" | "score" | "points";

export interface StatSummary {
  key: string;
  label: string;
  value: number;
  format: StatFormat;
  /** One short line of context, e.g. "412 independent". */
  note: string;
}

/** One day of volume by polarity. Counts, not shares. */
export interface DayVolume {
  /** ISO date. */
  date: string;
  negative: number;
  neutral: number;
  positive: number;
}

/** The distribution of item-level sentiment scores. */
export interface ScoreDistribution {
  /** Twenty bins from −1.0 to +1.0, each 0.1 wide. */
  bins: number[];
  mean: number;
  median: number;
  stdDev: number;
  count: number;
  /** The machine's one-sentence reading of the shape. */
  reading: string;
}

/** Items per channel per day. `counts[channel][day]`. */
export interface ChannelMatrix {
  channels: string[];
  /** Short weekday labels the API has already formatted. */
  days: string[];
  counts: number[][];
  reading: string;
}

export interface ShareOfVoiceRow {
  name: string;
  sharePct: number;
  /** Change in share against the previous window, in points. */
  deltaPoints: number;
  /** True for the watched subject itself. */
  isSubject: boolean;
}

/** The subject against its category, by share of mentions. */
export interface ShareOfVoice {
  rows: ShareOfVoiceRow[];
  reading: string;
}

/** Mentions by hour of day, today against the seven-day mean. */
export interface HourlyProfile {
  mean: number[];
  today: number[];
  /** Hours from this index onward carry the flag (a repeat, a spike). `null` for none. */
  flaggedFrom: number | null;
  reading: string;
}

export interface SourceRow {
  id: string;
  name: string;
  kind: SourceKind;
  items: number;
  /** Deduplicated audience. `null` when the source does not report one. */
  reach: number | null;
  split: SentimentSplit;
  /** Hours since the source last delivered, when it has gone quiet. `null` otherwise. */
  quietHours: number | null;
}

/** How well the forecasts have held up. */
export interface Calibration {
  /** One point per probability bucket. */
  buckets: { forecastPct: number; observedPct: number; count: number }[];
  /** Mean squared error of the probabilities. Lower is better; 0.25 is a coin. */
  brier: number;
  resolved: number;
  right: number;
  reading: string;
}

/** Everything the board renders. One request. */
export interface BriefSnapshot {
  range: BriefRange;
  meta: BriefMeta;
  net: NetSentiment;
  signal: SignalSummary | null;
  stories: StorySummary[];
  stats: StatSummary[];
  dailyVolume: DayVolume[];
  distribution: ScoreDistribution;
  channels: ChannelMatrix;
  shareOfVoice: ShareOfVoice;
  hourly: HourlyProfile;
  sources: SourceRow[];
  calibration: Calibration | null;
}
