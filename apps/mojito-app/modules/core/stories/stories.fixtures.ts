import {
  seeded,
  STORY_IDS,
  WATCH_IDS,
  type SourceId,
} from "@/modules/core/_shared/fixture-world";
import { netOf, toneOf } from "@/modules/core/_shared/sentiment";
import type {
  Channel,
  DayVolume,
  Polarity,
  SentimentSplit,
  SourceKind,
} from "@/modules/core/_shared/media.types";

import type {
  Story,
  StoryDetail,
  StoryItem,
  StoryItemsParams,
  StoryItemsResult,
  StoryListParams,
  StoryListResult,
  StorySourceRow,
} from "./stories.types";

/**
 * Stand-in data for Stories. **Delete this file when the endpoints land** — see
 * `stories.api.ts`.
 *
 * Deterministic throughout: fixed records for the twelve stories, and
 * `seeded()` from the shared fixture world for the hundreds of items under
 * them. No `Math.random()` anywhere, so a re-render is never mistaken for
 * movement and two screenshots can be compared.
 *
 * Unflattering on purpose. The recall story carries one Reuters wire copied
 * fourteen times across syndicators and a mirror, so `items` and
 * `independentItems` disagree loudly; several items report no reach; one is
 * already overridden by a person; two are hidden; and one is in Devanagari, so
 * the row has to survive a script the layout was not drawn against.
 *
 * **Story counts line up with the watches fixtures.** Six stories under
 * `northwind`, three under `northwind-recall`, one under `uk-grocers`, two
 * under `q1-results` — which is exactly what each watch's `usage.stories` says.
 * A watch claiming six stories that resolve to four is the kind of small lie
 * that makes a whole product feel untrustworthy.
 *
 * A story belongs to exactly one watch. The recall has a watch of its own, and
 * its stories are its own — they are not also counted under the standing
 * subject, or every figure would be double.
 */

const NOW = new Date("2026-09-03T09:15:00+01:00");

function hoursAgo(hours: number): string {
  return new Date(NOW.getTime() - hours * 3_600_000).toISOString();
}

function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

const WATCH_NAMES: Record<string, string> = {
  [WATCH_IDS.northwind]: "Northwind Foods",
  [WATCH_IDS.recall]: "Chilled-range packaging recall",
  [WATCH_IDS.grocers]: "UK grocers · category",
  [WATCH_IDS.q1]: "Q1 results",
};

/**
 * The six sources the Brief's ledger names, keyed by the shared ids so the two
 * fixture files cannot drift into naming different outlets.
 */
const SOURCES: Record<
  SourceId,
  { name: string; kind: SourceKind; reach: number | null }
> = {
  reuters: { name: "Reuters", kind: "original", reach: 41_200_000 },
  bbc: { name: "BBC News", kind: "original", reach: 28_400_000 },
  grocer: { name: "The Grocer", kind: "original", reach: 310_000 },
  yahoo: { name: "Yahoo News", kind: "syndicator", reach: 14_200_000 },
  "reddit-uk": { name: "r/unitedkingdom", kind: "social", reach: null },
  x: { name: "X", kind: "social", reach: null },
};

/** Syndicators and the mirror that carry the Reuters wire, by name. */
const CARRIERS = [
  { id: "yahoo", name: "Yahoo News", kind: "syndicator" as SourceKind },
  { id: "msn", name: "MSN", kind: "syndicator" as SourceKind },
  { id: "aol", name: "AOL", kind: "syndicator" as SourceKind },
  { id: "newsnow", name: "NewsNow", kind: "aggregator" as SourceKind },
  { id: "pressreader", name: "PressReader", kind: "mirror" as SourceKind },
];

interface Seed {
  id: string;
  name: string;
  watchId: string;
  status: Story["status"];
  split: SentimentSplit;
  mentions24h: number;
  velocityPct: number;
  spark: number[];
  items: number;
  independentItems: number;
  reach: number | null;
  firstSeenDaysAgo: number;
  lastSeenHoursAgo: number;
  reading: string;
}

const SEEDS: Seed[] = [
  {
    id: STORY_IDS[0],
    name: "Chilled-range packaging recall",
    watchId: WATCH_IDS.northwind,
    status: "live",
    split: { negative: 58, neutral: 30, positive: 12 },
    mentions24h: 412,
    velocityPct: 140,
    spark: [4, 6, 9, 14, 22, 31, 38, 42, 47, 61, 88, 112],
    items: 486,
    independentItems: 41,
    reach: 96_400_000,
    firstSeenDaysAgo: 6,
    lastSeenHoursAgo: 1,
    reading:
      "Press has settled into the recall's mechanics; social is still on the company's first statement.",
  },
  {
    id: STORY_IDS[1],
    name: "Annual sustainability report",
    watchId: WATCH_IDS.northwind,
    status: "fading",
    split: { negative: 9, neutral: 41, positive: 50 },
    mentions24h: 188,
    velocityPct: 12,
    spark: [30, 34, 31, 36, 40, 38, 35, 33, 34, 31, 30, 29],
    items: 212,
    independentItems: 63,
    reach: 18_900_000,
    firstSeenDaysAgo: 12,
    lastSeenHoursAgo: 3,
    reading: "Press and social agree, which is unusual and worth nothing more.",
  },
  {
    id: STORY_IDS[2],
    name: "CEO interview on pricing",
    watchId: WATCH_IDS.northwind,
    status: "live",
    split: { negative: 34, neutral: 44, positive: 22 },
    mentions24h: 231,
    velocityPct: 46,
    spark: [12, 14, 18, 22, 26, 31, 28, 24, 27, 33, 41, 52],
    items: 268,
    independentItems: 38,
    reach: 22_700_000,
    firstSeenDaysAgo: 3,
    lastSeenHoursAgo: 2,
    reading:
      "Social turned on the interview six hours before the press wrote it up.",
  },
  {
    id: STORY_IDS[3],
    name: "Harbor Park distribution centre",
    watchId: WATCH_IDS.northwind,
    status: "fading",
    split: { negative: 21, neutral: 61, positive: 18 },
    mentions24h: 74,
    velocityPct: -18,
    spark: [22, 20, 19, 17, 16, 14, 13, 12, 11, 9, 8, 7],
    items: 143,
    independentItems: 44,
    reach: 4_100_000,
    firstSeenDaysAgo: 19,
    lastSeenHoursAgo: 9,
    reading: "Neither channel has anything new; the story is running down.",
  },
  {
    id: STORY_IDS[4],
    name: "Plant-based range trailed",
    watchId: WATCH_IDS.northwind,
    status: "fading",
    split: { negative: 12, neutral: 48, positive: 40 },
    mentions24h: 52,
    velocityPct: -31,
    spark: [18, 17, 15, 14, 12, 11, 9, 8, 7, 6, 5, 4],
    items: 96,
    independentItems: 29,
    reach: null,
    firstSeenDaysAgo: 22,
    lastSeenHoursAgo: 14,
    reading: "Only social ever carried this one.",
  },
  {
    id: STORY_IDS[5],
    name: "Union ballot at the Leeds depot",
    watchId: WATCH_IDS.northwind,
    status: "live",
    split: { negative: 47, neutral: 39, positive: 14 },
    mentions24h: 118,
    velocityPct: 62,
    spark: [6, 7, 9, 11, 14, 16, 18, 21, 24, 29, 36, 44],
    items: 154,
    independentItems: 31,
    reach: 6_800_000,
    firstSeenDaysAgo: 4,
    lastSeenHoursAgo: 1,
    reading:
      "Press is quoting the union; social is quoting the depot floor, and they disagree.",
  },
  {
    id: "recall-supplier",
    name: "Packaging supplier named in the recall",
    watchId: WATCH_IDS.recall,
    status: "live",
    split: { negative: 51, neutral: 40, positive: 9 },
    mentions24h: 176,
    velocityPct: 88,
    spark: [3, 5, 8, 11, 15, 19, 24, 28, 33, 41, 52, 68],
    items: 204,
    independentItems: 22,
    reach: 31_500_000,
    firstSeenDaysAgo: 3,
    lastSeenHoursAgo: 1,
    reading: "The supplier's name reached social first and press followed.",
  },
  {
    id: "recall-fsa",
    name: "Food standards statement",
    watchId: WATCH_IDS.recall,
    status: "live",
    split: { negative: 24, neutral: 66, positive: 10 },
    mentions24h: 94,
    velocityPct: 21,
    spark: [9, 11, 10, 12, 14, 13, 15, 17, 16, 19, 22, 26],
    items: 118,
    independentItems: 27,
    reach: 12_300_000,
    firstSeenDaysAgo: 4,
    lastSeenHoursAgo: 2,
    reading: "A procedural story: press carried it, social did not.",
  },
  {
    id: "recall-refunds",
    name: "Refund process complaints",
    watchId: WATCH_IDS.recall,
    status: "fading",
    split: { negative: 71, neutral: 24, positive: 5 },
    mentions24h: 63,
    velocityPct: -12,
    spark: [21, 19, 18, 16, 15, 13, 12, 11, 10, 9, 8, 7],
    items: 88,
    independentItems: 9,
    reach: null,
    firstSeenDaysAgo: 5,
    lastSeenHoursAgo: 6,
    reading:
      "Almost entirely social. The press never wrote about the refunds at all.",
  },
  {
    id: "grocers-margins",
    name: "Grocery margins under pressure",
    watchId: WATCH_IDS.grocers,
    status: "fading",
    split: { negative: 33, neutral: 55, positive: 12 },
    mentions24h: 41,
    velocityPct: -8,
    spark: [14, 13, 13, 12, 11, 11, 10, 9, 9, 8, 7, 7],
    items: 119,
    independentItems: 48,
    reach: 2_900_000,
    firstSeenDaysAgo: 26,
    lastSeenHoursAgo: 31,
    reading: "Trade press only, and slowing.",
  },
  {
    id: "q1-beat",
    name: "Q1 revenue beats guidance",
    watchId: WATCH_IDS.q1,
    status: "closed",
    split: { negative: 8, neutral: 34, positive: 58 },
    mentions24h: 0,
    velocityPct: 0,
    spark: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    items: 264,
    independentItems: 71,
    reach: 44_800_000,
    firstSeenDaysAgo: 241,
    lastSeenHoursAgo: 187 * 24,
    reading: "Closed in March. Kept for the record.",
  },
  {
    id: "q1-guidance",
    name: "Full-year guidance held",
    watchId: WATCH_IDS.q1,
    status: "closed",
    split: { negative: 14, neutral: 68, positive: 18 },
    mentions24h: 0,
    velocityPct: 0,
    spark: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    items: 97,
    independentItems: 34,
    reach: 9_200_000,
    firstSeenDaysAgo: 239,
    lastSeenHoursAgo: 188 * 24,
    reading: "Closed in March. Kept for the record.",
  },
];

function toStory(seed: Seed): Story {
  return {
    id: seed.id,
    name: seed.name,
    watchId: seed.watchId,
    watchName: WATCH_NAMES[seed.watchId] ?? seed.watchId,
    status: seed.status,
    tone: toneOf(seed.split),
    split: seed.split,
    mentions24h: seed.mentions24h,
    velocityPct: seed.velocityPct,
    spark: seed.spark,
    items: seed.items,
    independentItems: seed.independentItems,
    sources: seed.status === "closed" ? 6 : 11,
    reach: seed.reach,
    firstSeenAt: daysAgo(seed.firstSeenDaysAgo),
    lastSeenAt: hoursAgo(seed.lastSeenHoursAgo),
  };
}

/** The session's stories. Renames land here and die with the tab. */
const STORIES = new Map<string, Story>(
  SEEDS.map((seed) => [seed.id, toStory(seed)]),
);
const SEED_BY_ID = new Map<string, Seed>(SEEDS.map((seed) => [seed.id, seed]));

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function listStoriesFixture(params: StoryListParams): StoryListResult {
  const term = params.search.trim().toLowerCase();

  const filtered = SEEDS.map((seed) => STORIES.get(seed.id))
    .filter((story): story is Story => story !== undefined)
    .filter((story) => !params.status || story.status === params.status)
    .filter((story) => !params.tone || story.tone === params.tone)
    .filter((story) => !params.watch || story.watchId === params.watch)
    // Story names only — exactly what the shell advertises.
    .filter(
      (story) => term.length === 0 || story.name.toLowerCase().includes(term),
    );

  const sorted = sortStories(filtered, params.ordering);
  const start = (params.page - 1) * params.pageSize;

  return {
    rows: sorted.slice(start, start + params.pageSize),
    total: sorted.length,
  };
}

export function getStoryFixture(id: string): StoryDetail {
  const story = STORIES.get(id);
  const seed = SEED_BY_ID.get(id);
  if (!story || !seed) throw new Error(`NOT_FOUND: no story with id ${id}`);

  const items = itemsFor(id);
  const hidden = items.filter((item) => item.hidden).length;
  const overrides = items.filter((item) => item.override !== null).length;

  return {
    ...story,
    net: {
      value: netOf(story.split),
      deltaPoints: seed.velocityPct > 0 ? -9 : 4,
      deltaDays: 3,
    },
    daily: dailyFor(seed),
    divergence: divergenceFor(seed),
    topSources: topSourcesFor(items),
    originals: seed.independentItems,
    signals: signalsFor(seed),
    overrides,
    hidden,
  };
}

export function listStoryItemsFixture(
  params: StoryItemsParams,
): StoryItemsResult {
  const all = itemsFor(params.storyId);
  const hiddenTotal = all.filter((item) => item.hidden).length;

  const filtered = all
    .filter((item) => params.includeHidden || !item.hidden)
    .filter((item) => !params.channel || item.channel === params.channel)
    .filter(
      (item) => !params.polarity || readPolarity(item) === params.polarity,
    );

  const start = (params.page - 1) * params.pageSize;

  return {
    rows: filtered
      .slice(start, start + params.pageSize)
      .map((item) => structuredClone(item)),
    total: filtered.length,
    hiddenTotal,
  };
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export function renameStoryFixture(id: string, name: string): StoryDetail {
  const story = STORIES.get(id);
  if (!story) throw new Error(`NOT_FOUND: no story with id ${id}`);
  STORIES.set(id, { ...story, name: name.trim() });
  return getStoryFixture(id);
}

export function overrideItemFixture(
  id: string,
  polarity: Polarity | null,
): StoryItem {
  const item = requireItem(id);
  item.override =
    polarity === null
      ? null
      : { polarity, by: "K. Chaudhary", at: NOW.toISOString() };
  return structuredClone(item);
}

export function hideItemFixture(id: string): StoryItem {
  const item = requireItem(id);
  item.hidden = true;
  return structuredClone(item);
}

export function unhideItemFixture(id: string): StoryItem {
  const item = requireItem(id);
  item.hidden = false;
  return structuredClone(item);
}

// ---------------------------------------------------------------------------
// The items
// ---------------------------------------------------------------------------

const ITEMS = new Map<string, StoryItem[]>();

function itemsFor(storyId: string): StoryItem[] {
  const existing = ITEMS.get(storyId);
  if (existing) return existing;

  const seed = SEED_BY_ID.get(storyId);
  if (!seed) throw new Error(`NOT_FOUND: no story with id ${storyId}`);

  const built = buildItems(seed);
  ITEMS.set(storyId, built);
  return built;
}

function requireItem(id: string): StoryItem {
  for (const items of ITEMS.values()) {
    const found = items.find((item) => item.id === id);
    if (found) return found;
  }
  throw new Error(`NOT_FOUND: no item with id ${id}`);
}

const CHANNELS: Channel[] = ["press", "social", "broadcast", "forums", "blogs"];

/** Who reports first-hand, and who carries what someone else reported. */
const ORIGINAL_SOURCES: SourceId[] = ["reuters", "bbc", "grocer"];
const CARRIED_SOURCES: SourceId[] = ["yahoo", "reddit-uk", "x"];

const HEADLINES = [
  "Northwind widens chilled-range recall to three more lines",
  "What shoppers should do about the Northwind recall",
  "Packaging supplier named as recall spreads",
  "Retailer pulls the affected lines from shelves",
  "Recall timeline: what happened, and when",
  "Northwind shares steady despite the recall",
  "Analysts call the recall contained",
  "Union calls for a Leeds depot review",
  "Grocer of the year? Not this week",
  "Food standards body issues its statement",
];

const EXCERPT =
  "The company said the affected products were withdrawn on the morning of the second, and that customers who had bought them should return them to any store for a refund. It declined to say how many units were involved.";

/**
 * The documents under a story.
 *
 * Everything is derived from the story's own seed so the numbers agree with its
 * summary — the same count, the same independent share, the same polarity mix.
 * Then four things are planted, because they are the four the layout has to
 * survive: a wire story copied fourteen times, an item with no reach, a headline
 * in Devanagari, and two items a person has already acted on.
 */
function buildItems(seed: Seed): StoryItem[] {
  const random = seeded(hash(seed.id));
  const count = Math.min(120, Math.max(40, Math.round(seed.items / 4)));
  const independentShare = seed.independentItems / Math.max(1, seed.items);
  const items: StoryItem[] = [];

  for (let index = 0; index < count; index += 1) {
    const roll = random();
    const original = roll < independentShare;
    const sourceId: SourceId = original
      ? (ORIGINAL_SOURCES[index % ORIGINAL_SOURCES.length] ?? "reuters")
      : (CARRIED_SOURCES[index % CARRIED_SOURCES.length] ?? "x");
    const source = SOURCES[sourceId];
    const polarity = pickPolarity(seed.split, random());
    const score = scoreFor(polarity, random());

    items.push({
      id: `${seed.id}-item-${index + 1}`,
      storyId: seed.id,
      title: HEADLINES[index % HEADLINES.length] ?? seed.name,
      url: `https://example.invalid/${seed.id}/${index + 1}`,
      excerpt: EXCERPT,
      sourceId,
      sourceName: source.name,
      sourceKind: source.kind,
      channel:
        source.kind === "social"
          ? "social"
          : (CHANNELS[index % CHANNELS.length] ?? "press"),
      language: "en",
      publishedAt: hoursAgo(1 + index * 2),
      collectedAt: hoursAgo(index * 2),
      // Several items report no reach at all. `null` is not zero, and the row
      // has to say so with an em dash rather than a number nobody measured.
      reach: index % 7 === 0 ? null : source.reach,
      score,
      polarity,
      override: null,
      hidden: false,
      similarCount: 0,
      duplicateOf: null,
    });
  }

  plantWire(items);
  plantDevanagari(items);
  plantHumanActions(items);

  return items;
}

/**
 * One Reuters wire, carried fourteen times.
 *
 * The single most important thing this page exists to make visible. Counted as
 * mentions it is fifteen things happening; counted honestly it is one story and
 * fourteen copies, and the difference is the whole argument for the independent
 * count sitting beside every total.
 */
function plantWire(items: StoryItem[]): void {
  const original = items[0];
  if (!original) return;

  original.sourceId = "reuters";
  original.sourceName = "Reuters";
  original.sourceKind = "original";
  original.channel = "press";
  original.title = "Northwind recalls chilled range over packaging fault";
  original.similarCount = 14;

  for (let copy = 0; copy < 14; copy += 1) {
    const carrier = CARRIERS[copy % CARRIERS.length]!;
    const target = items[copy + 1];
    if (!target) break;
    target.title = original.title;
    target.sourceId = carrier.id;
    target.sourceName = carrier.name;
    target.sourceKind = carrier.kind;
    target.channel = "press";
    target.duplicateOf = original.id;
    target.polarity = original.polarity;
    target.score = original.score;
    // A mirror reports no audience of its own.
    target.reach = carrier.kind === "mirror" ? null : target.reach;
  }
}

/** A title in a script the layout was not drawn against. */
function plantDevanagari(items: StoryItem[]): void {
  const target = items[items.length - 3];
  if (!target) return;
  target.title = "नर्थविन्ड फुड्सले चिस्यान शृंखलाका उत्पादन फिर्ता बोलायो";
  target.excerpt =
    "कम्पनीले भनेको छ कि प्रभावित उत्पादनहरू भदौ २ को बिहान फिर्ता बोलाइएको थियो र किनेका ग्राहकहरूले जुनसुकै पसलमा फिर्ता गर्न सक्नेछन्।";
  target.language = "ne";
  target.sourceName = "Kantipur";
  target.sourceKind = "original";
  target.channel = "press";
}

/**
 * The two things a person has already done to this story.
 *
 * Both have to render before anyone touches the page: an override the machine
 * disagreed with, and two hidden items that must still be findable.
 */
function plantHumanActions(items: StoryItem[]): void {
  const overridden = items[3];
  if (overridden) {
    overridden.override = {
      polarity: "neutral",
      by: "K. Chaudhary",
      at: hoursAgo(20),
    };
  }
  for (const index of [6, 11]) {
    const target = items[index];
    if (target) target.hidden = true;
  }
}

// ---------------------------------------------------------------------------
// Derived panels
// ---------------------------------------------------------------------------

function dailyFor(seed: Seed): DayVolume[] {
  const random = seeded(hash(`${seed.id}-daily`));
  const days = Math.min(30, Math.max(3, seed.firstSeenDaysAgo));
  const peak = Math.max(6, Math.round(seed.mentions24h / 3) || 12);

  return Array.from({ length: days }, (_, index) => {
    const ramp = (index + 1) / days;
    const total = Math.max(1, Math.round(peak * ramp * (0.5 + random())));
    const negative = Math.round((total * seed.split.negative) / 100);
    const neutral = Math.round((total * seed.split.neutral) / 100);
    return {
      date: isoDate(days - index),
      negative,
      neutral,
      positive: Math.max(0, total - negative - neutral),
    };
  });
}

function divergenceFor(seed: Seed): {
  press: number[];
  social: number[];
  from: string;
  to: string;
  reading: string;
} {
  const random = seeded(hash(`${seed.id}-split`));
  const net = netOf(seed.split);
  const press = Array.from({ length: 12 }, (_, index) =>
    Math.round(net * (0.4 + (index / 11) * 0.6) + (random() - 0.5) * 8),
  );
  const social = Array.from({ length: 12 }, (_, index) =>
    Math.round(net * (0.9 + (index / 11) * 0.5) - 10 + (random() - 0.5) * 12),
  );

  return {
    press,
    social,
    from: "24H AGO",
    to: "NOW",
    reading: seed.reading,
  };
}

function topSourcesFor(items: StoryItem[]): StorySourceRow[] {
  const tally = new Map<string, StorySourceRow>();

  for (const item of items) {
    if (item.hidden) continue;
    const row = tally.get(item.sourceId) ?? {
      id: item.sourceId,
      name: item.sourceName,
      kind: item.sourceKind,
      items: 0,
      split: { negative: 0, neutral: 0, positive: 0 },
      reach: item.reach,
    };
    row.items += 1;
    row.split[readPolarity(item)] += 1;
    tally.set(item.sourceId, row);
  }

  return [...tally.values()]
    .map((row) => ({ ...row, split: toPercent(row.split) }))
    .sort((a, b) => b.items - a.items)
    .slice(0, 8);
}

function signalsFor(seed: Seed): StoryDetail["signals"] {
  if (seed.status === "closed") return [];

  const signals: StoryDetail["signals"] = [];
  if (seed.velocityPct >= 60) {
    signals.push({
      kind: "spike",
      at: hoursAgo(4),
      headline: `Mentions up ${seed.velocityPct}% against the previous day.`,
    });
  }
  if (seed.split.negative >= 45) {
    signals.push({
      kind: "shift",
      at: hoursAgo(11),
      headline: "Net sentiment fell nine points in three days.",
    });
  }
  if (seed.reading.toLowerCase().includes("social")) {
    signals.push({
      kind: "divergence",
      at: hoursAgo(7),
      headline: "Press and social are telling different stories.",
    });
  }
  if (seed.velocityPct <= -25) {
    signals.push({
      kind: "quiet",
      at: hoursAgo(18),
      headline: "Volume has fallen by a third and is still falling.",
    });
  }
  return signals;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** A person's override is what the row means; the machine's is what it started as. */
function readPolarity(item: StoryItem): Polarity {
  return item.override?.polarity ?? item.polarity;
}

function pickPolarity(split: SentimentSplit, roll: number): Polarity {
  const negative = split.negative / 100;
  const neutral = negative + split.neutral / 100;
  if (roll < negative) return "negative";
  if (roll < neutral) return "neutral";
  return "positive";
}

function scoreFor(polarity: Polarity, roll: number): number {
  const base =
    polarity === "negative" ? -0.75 : polarity === "positive" ? 0.65 : 0.02;
  return Number((base + (roll - 0.5) * 0.35).toFixed(2));
}

function toPercent(counts: SentimentSplit): SentimentSplit {
  const total = counts.negative + counts.neutral + counts.positive;
  if (total === 0) return { negative: 0, neutral: 0, positive: 0 };
  const negative = Math.round((counts.negative / total) * 100);
  const neutral = Math.round((counts.neutral / total) * 100);
  return { negative, neutral, positive: Math.max(0, 100 - negative - neutral) };
}

function isoDate(daysBack: number): string {
  const date = new Date(NOW.getTime() - daysBack * 86_400_000);
  return date.toISOString().slice(0, 10);
}

const ORDER_FIELDS: Record<string, (story: Story) => number | string> = {
  "-mentions_24h": (story) => -story.mentions24h,
  mentions24h: (story) => story.mentions24h,
  velocityPct: (story) => story.velocityPct,
  independentItems: (story) => story.independentItems,
  lastSeenAt: (story) => story.lastSeenAt,
};

function sortStories(rows: Story[], ordering: string): Story[] {
  const descending = ordering.startsWith("-") && ordering !== "-mentions_24h";
  const key = descending ? ordering.slice(1) : ordering;
  const read = ORDER_FIELDS[ordering] ?? ORDER_FIELDS[key];
  if (!read) return rows;

  const sorted = [...rows].sort((a, b) => {
    const left = read(a);
    const right = read(b);
    return typeof left === "string" && typeof right === "string"
      ? left.localeCompare(right)
      : Number(left) - Number(right);
  });

  return descending ? sorted.reverse() : sorted;
}

/** A stable 32-bit hash, so a story always generates the same items. */
function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}
