import { WATCH_IDS } from "@/modules/core/_shared/fixture-world";
import type { DayVolume } from "@/modules/core/_shared/media.types";

import type { BriefRange, BriefSnapshot, StorySummary } from "./brief.types";

/**
 * Stand-in data for the Brief, until the brief endpoint exists.
 *
 * This file is the **only** thing that gets deleted when the backend lands —
 * `brief.api.ts` swaps one line and everything above it is untouched.
 *
 * Two rules it holds itself to, because placeholder-driven layout is how a
 * board ships pretty and breaks on contact with production:
 *
 * 1. **Deterministic.** Fixed arrays, no `Math.random()`. The board renders the
 *    same numbers on every fetch, so a re-render is never mistaken for live
 *    movement.
 * 2. **Unflattering.** The last three days are five times the median and
 *    overflow a naive column scale; one source has gone quiet; one forecast was
 *    wrong; the subject's share of voice is up for a bad reason. If the board
 *    looks good on this, it will look good on a real morning.
 *
 * The scenario: Northwind Foods, a fictional grocer, on the third morning of a
 * packaging recall.
 */

const EDITION = "2026-09-02T07:00:00+01:00";

/** Daily net sentiment, 4 Aug → 2 Sep. Drifts around +10, then the recall. */
const NET_SERIES = [
  10, 12, 11, 9, 14, 13, 15, 12, 10, 11, 9, 8, 12, 14, 13, 11, 10, 9, 10, 12,
  11, 10, 8, 9, 7, 6, -3, -9, -12, -12,
];

const STORIES: StorySummary[] = [
  {
    id: "recall",
    name: "Chilled-range packaging recall",
    split: { negative: 58, neutral: 30, positive: 12 },
    tone: "negative",
    mentions24h: 412,
    velocityPct: 140,
    spark: [4, 6, 9, 14, 22, 31, 38, 42, 47, 61, 88, 112],
  },
  {
    id: "sustainability",
    name: "Annual sustainability report",
    split: { negative: 9, neutral: 41, positive: 50 },
    tone: "positive",
    mentions24h: 188,
    velocityPct: 12,
    spark: [30, 34, 31, 36, 40, 38, 35, 33, 34, 31, 30, 29],
  },
  {
    id: "ceo-interview",
    name: "CEO interview on pricing",
    split: { negative: 34, neutral: 44, positive: 22 },
    tone: "mixed",
    mentions24h: 131,
    velocityPct: 38,
    spark: [10, 12, 18, 25, 24, 22, 27, 30, 33, 35, 34, 38],
  },
  {
    id: "harbor",
    name: "Harbor Logistics contract",
    split: { negative: 6, neutral: 62, positive: 32 },
    tone: "neutral",
    mentions24h: 77,
    velocityPct: -4,
    spark: [20, 22, 21, 19, 18, 20, 21, 19, 18, 17, 18, 17],
  },
  {
    id: "plant-based",
    name: "Plant-based line launch, Nordics",
    split: { negative: 12, neutral: 38, positive: 50 },
    tone: "positive",
    mentions24h: 64,
    velocityPct: 9,
    spark: [8, 10, 12, 11, 14, 16, 15, 17, 18, 17, 19, 20],
  },
  {
    id: "union-leeds",
    name: "Union talks at the Leeds site",
    split: { negative: 44, neutral: 46, positive: 10 },
    tone: "negative",
    mentions24h: 52,
    velocityPct: -22,
    spark: [22, 20, 21, 18, 16, 17, 15, 14, 13, 14, 12, 11],
  },
];

/** Items per day, 4 Aug → 2 Sep. The last three days are the recall. */
const DAILY_TOTALS = [
  72, 68, 80, 76, 64, 58, 61, 84, 90, 78, 70, 66, 62, 74, 88, 96, 82, 70, 64,
  68, 92, 104, 96, 84, 76, 70, 118, 260, 372, 412,
];

const RECALL_NEGATIVE_SHARE = [0.42, 0.52, 0.56, 0.58];

function buildDailyVolume(): DayVolume[] {
  const start = new Date("2026-08-04T00:00:00Z");

  return DAILY_TOTALS.map((total, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);

    const recallDay =
      index - (DAILY_TOTALS.length - RECALL_NEGATIVE_SHARE.length);
    const negativeShare =
      recallDay >= 0
        ? (RECALL_NEGATIVE_SHARE[recallDay] ?? 0.58)
        : 0.14 + ((index * 7) % 5) * 0.01;
    const positiveShare =
      recallDay >= 0 ? 0.14 : 0.36 + ((index * 3) % 4) * 0.02;

    const negative = Math.round(total * negativeShare);
    const positive = Math.round(total * positiveShare);

    return {
      date: date.toISOString().slice(0, 10),
      negative,
      positive,
      neutral: total - negative - positive,
    };
  });
}

const SNAPSHOT: BriefSnapshot = {
  range: "30d",
  meta: {
    subject: "Northwind Foods",
    watchId: WATCH_IDS.northwind,
    editionAt: EDITION,
    collectedTo: "2026-09-02T06:52:00+01:00",
    compiledAt: "2026-09-02T06:58:00+01:00",
    items: 1284,
    independentItems: 412,
    sourcesMissing: 3,
  },
  net: {
    value: -12,
    deltaPoints: -24,
    deltaDays: 6,
    reason: "24 points in six days, all of it the recall",
    series: NET_SERIES,
    ticks: [
      { index: 0, label: "4 Aug" },
      { index: 7, label: "11 Aug" },
      { index: 14, label: "18 Aug" },
      { index: 21, label: "25 Aug" },
      { index: 29, label: "2 Sep" },
    ],
    annotation: { index: 26, label: "Recall first seen · Sun 21:10" },
  },
  signal: {
    kind: "divergence",
    headline: "Press and social have stopped agreeing about the CEO interview.",
    reading:
      "Press read a candid cost story; social read an admission. The gap is 31 points and grew nine overnight, the widest divergence on any Northwind story this year.",
    storyId: "ceo-interview",
    press: [6, 5, 7, 4, 6, 8, 5, 4, 6, 5, 4, 4],
    social: [2, -4, -8, -12, -14, -18, -17, -20, -22, -25, -26, -27],
    from: "Fri 06:30",
    to: "Tue 06:50",
  },
  stories: STORIES,
  stats: [
    {
      key: "reach",
      label: "Reach",
      value: 14_200_000,
      format: "compact",
      note: "people, deduplicated",
    },
    {
      key: "items",
      label: "Items",
      value: 1284,
      format: "count",
      note: "412 independent",
    },
    {
      key: "share",
      label: "Share of voice",
      value: 38,
      format: "percent",
      note: "+11 vs last week",
    },
    {
      key: "mean",
      label: "Mean score",
      value: -0.14,
      format: "score",
      note: "σ 0.41 · n 1,284",
    },
    {
      key: "gap",
      label: "Press · social gap",
      value: 31,
      format: "points",
      note: "points, widest this year",
    },
    {
      key: "brier",
      label: "Forecast Brier",
      value: 0.19,
      format: "score",
      note: "8 of 13 right",
    },
  ],
  dailyVolume: buildDailyVolume(),
  distribution: {
    bins: [
      6, 11, 19, 34, 52, 74, 96, 118, 132, 141, 156, 128, 96, 78, 54, 38, 24,
      16, 10, 5,
    ],
    mean: -0.14,
    median: -0.08,
    stdDev: 0.41,
    count: 1284,
    reading:
      "A long negative tail, not a shifted centre: most items are still near zero, and the mean is pulled down by a third of the recall coverage scoring below −0.5.",
  },
  channels: {
    channels: ["Press", "Broadcast", "Social", "Forums", "Newsletters"],
    days: ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"],
    counts: [
      [22, 18, 26, 9, 12, 48, 61],
      [0, 2, 3, 0, 4, 14, 31],
      [38, 41, 56, 44, 52, 120, 168],
      [8, 6, 12, 14, 18, 26, 34],
      [4, 3, 6, 0, 0, 9, 11],
    ],
    reading:
      "Social led every day, by two to three times. Broadcast arrived Monday and doubled Tuesday, which is the pattern that precedes a national print cycle.",
  },
  shareOfVoice: {
    rows: [
      {
        name: "Northwind Foods",
        sharePct: 38,
        deltaPoints: 11,
        isSubject: true,
      },
      {
        name: "Harrow & Sons",
        sharePct: 24,
        deltaPoints: -4,
        isSubject: false,
      },
      { name: "Bellweather", sharePct: 21, deltaPoints: -5, isSubject: false },
      { name: "Crane Foods", sharePct: 17, deltaPoints: -2, isSubject: false },
    ],
    reading:
      "Share is up because the recall is loud, not because the brand is winning.",
  },
  hourly: {
    mean: [
      3, 2, 2, 1, 1, 2, 4, 7, 9, 10, 9, 8, 8, 9, 8, 7, 7, 6, 6, 7, 6, 5, 4, 3,
    ],
    today: [
      4, 3, 2, 2, 6, 9, 14, 18, 22, 21, 19, 17, 16, 15, 14, 13, 12, 12, 11, 12,
      10, 9, 16, 21,
    ],
    flaggedFrom: 22,
    reading:
      "Today runs two to three times the weekly rhythm from 05:00, and the evening lift at 22:00 is the broadcast repeat.",
  },
  sources: [
    {
      id: "x",
      name: "X",
      kind: "social",
      items: 412,
      reach: 3_800_000,
      split: { negative: 62, neutral: 28, positive: 10 },
      quietHours: null,
    },
    {
      id: "reddit-uk",
      name: "Reddit · r/unitedkingdom",
      kind: "social",
      items: 96,
      reach: 600_000,
      split: { negative: 55, neutral: 33, positive: 12 },
      quietHours: null,
    },
    {
      id: "yahoo",
      name: "Yahoo News",
      kind: "syndicator",
      items: 58,
      reach: 2_300_000,
      split: { negative: 52, neutral: 36, positive: 12 },
      quietHours: null,
    },
    {
      id: "bbc",
      name: "BBC News",
      kind: "original",
      items: 41,
      reach: 6_100_000,
      split: { negative: 50, neutral: 40, positive: 10 },
      quietHours: null,
    },
    {
      id: "grocer",
      name: "The Grocer",
      kind: "original",
      items: 37,
      reach: 400_000,
      split: { negative: 24, neutral: 58, positive: 18 },
      quietHours: null,
    },
    {
      id: "reuters",
      name: "Reuters",
      kind: "original",
      items: 0,
      reach: null,
      split: { negative: 0, neutral: 100, positive: 0 },
      quietHours: 6,
    },
  ],
  calibration: {
    buckets: [
      { forecastPct: 20, observedPct: 25, count: 4 },
      { forecastPct: 35, observedPct: 33, count: 3 },
      { forecastPct: 55, observedPct: 50, count: 2 },
      { forecastPct: 62, observedPct: 75, count: 4 },
      { forecastPct: 80, observedPct: 71, count: 7 },
    ],
    brier: 0.19,
    resolved: 13,
    right: 8,
    reading:
      "Above the line we were under-confident; below it, over. Square size is how many forecasts sit in the bucket.",
  },
};

/**
 * The board for one window.
 *
 * Only `30d` has numbers; the range is echoed back so the hook's cache key and
 * the response agree, which is what the real endpoint will do too.
 */
export function buildBriefFixture(range: BriefRange): BriefSnapshot {
  return { ...SNAPSHOT, range };
}
