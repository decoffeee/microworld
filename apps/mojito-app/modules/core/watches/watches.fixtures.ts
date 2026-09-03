import type { Channel } from "@/modules/core/_shared/media.types";
import {
  seeded,
  SOURCE_IDS,
  WATCH_IDS,
} from "@/modules/core/_shared/fixture-world";

import { EMPTY_WATCH_FORM } from "./watches.constants";
import type {
  EntityRef,
  QueryPreview,
  Watch,
  WatchDetail,
  WatchFormValues,
  WatchListParams,
  WatchListResult,
  WatchQuery,
  WatchScope,
} from "./watches.types";

/**
 * Stand-in data for Watches. **Delete this file when the endpoint lands** — see
 * `watches.api.ts`.
 *
 * Two rules it holds itself to, because placeholder-driven layout is how a list
 * page ships pretty and breaks on contact with production:
 *
 * 1. **Deterministic.** Fixed records, and `seeded()` from the shared fixture
 *    world where a hundred plausible rows are needed. No `Math.random()`: the
 *    same numbers on every render, so a re-render is never mistaken for
 *    movement and two screenshots can be compared.
 * 2. **Unflattering.** One watch has gone quiet for thirty-one hours with two
 *    sources missing; one has never collected anything at all; one is archived;
 *    one is paused. If the list reads correctly on these, it reads correctly on
 *    a real morning.
 *
 * The ids come from `_shared/fixture-world.ts` rather than being typed here, so
 * the Brief's subject and the Stories list resolve to watches that exist.
 *
 * Edits made in this session live in a module-level `Map` and die with the tab.
 * That is a stand-in for a server, not persistence — nothing here survives a
 * reload, and nothing should be built as if it does.
 */

const NOW = new Date("2026-09-03T09:15:00+01:00");

/** `n` hours before the fixture's "now", as an ISO string. */
function hoursAgo(hours: number): string {
  return new Date(NOW.getTime() - hours * 3_600_000).toISOString();
}

/** `n` days before the fixture's "now", as an ISO string. */
function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

const ENTITIES: EntityRef[] = [
  {
    id: "northwind-foods",
    name: "Northwind Foods",
    kind: "organization",
    country: "GB",
  },
  {
    id: "northwind-chilled",
    name: "Northwind Chilled Range",
    kind: "product",
    country: null,
  },
  { id: "a-mehta", name: "Anita Mehta", kind: "person", country: "GB" },
  { id: "harbor-park", name: "Harbor Park", kind: "place", country: "GB" },
  {
    id: "greenfield",
    name: "Greenfield Grocers",
    kind: "organization",
    country: "GB",
  },
  { id: "vale-foods", name: "Vale Foods", kind: "organization", country: "IE" },
  { id: "leeds-depot", name: "Leeds Depot", kind: "place", country: "GB" },
  { id: "usdaw", name: "Usdaw", kind: "organization", country: "GB" },
];

const ALL_CHANNELS: Channel[] = [
  "press",
  "broadcast",
  "social",
  "forums",
  "blogs",
];

/**
 * The five watches.
 *
 * `northwind` is the Brief's subject and the only healthy one. `uk-grocers` is
 * the row the list exists to surface: still marked active, collecting from nine
 * of eleven sources, and silent for thirty-one hours. `plant-based-launch` has
 * never collected — a different fact from collecting zero — and nothing depends
 * on it yet.
 */
const SEED: WatchDetail[] = [
  {
    id: WATCH_IDS.northwind,
    name: "Northwind Foods",
    kind: "subject",
    status: "active",
    window: null,
    entities: [ENTITIES[0]!, ENTITIES[1]!],
    usage: { brief: true, stories: 6, signals: 2 },
    health: {
      lastCollectedAt: hoursAgo(1),
      items7d: 2840,
      independent7d: 612,
      sourcesExpected: 11,
      sourcesDelivering: 11,
    },
    updatedAt: daysAgo(6),
    updatedBy: "K. Chaudhary",
    createdAt: daysAgo(214),
    createdBy: "K. Chaudhary",
    query: {
      mode: "keyword",
      all: ["Northwind"],
      any: ["Northwind Foods", "Northwind Chilled", "@northwindfoods"],
      none: ["Northwind Energy", "Northwind Aviation"],
      boolean: "",
      caseMode: "hybrid",
    },
    scope: {
      channels: ALL_CHANNELS,
      languages: [],
      countries: ["GB", "IE"],
    },
    history: [
      {
        at: daysAgo(6),
        by: "K. Chaudhary",
        summary: "Query · excluded 'Northwind Aviation' after nine false hits",
      },
      {
        at: daysAgo(41),
        by: "R. Shrestha",
        summary: "Scope · added Ireland",
      },
      {
        at: daysAgo(214),
        by: "K. Chaudhary",
        summary: "Created as a standing subject",
      },
    ],
  },
  {
    id: WATCH_IDS.recall,
    name: "Chilled-range packaging recall",
    kind: "event",
    status: "active",
    window: { from: "2026-08-28", to: null },
    entities: [ENTITIES[1]!, ENTITIES[0]!],
    usage: { brief: false, stories: 3, signals: 1 },
    health: {
      lastCollectedAt: hoursAgo(1),
      items7d: 1207,
      independent7d: 148,
      sourcesExpected: 11,
      sourcesDelivering: 11,
    },
    updatedAt: daysAgo(2),
    updatedBy: "R. Shrestha",
    createdAt: daysAgo(6),
    createdBy: "R. Shrestha",
    query: {
      mode: "boolean",
      all: [],
      any: [],
      none: [],
      boolean:
        '(Northwind NEAR/5 (recall OR withdrawal OR "do not eat")) AND NOT title:"share price"',
      caseMode: "off",
    },
    scope: {
      channels: ["press", "broadcast", "social", "forums"],
      languages: ["en"],
      countries: ["GB"],
    },
    history: [
      {
        at: daysAgo(2),
        by: "R. Shrestha",
        summary:
          'Query · added NEAR/5 after "recall" alone pulled in the 2024 story',
      },
      {
        at: daysAgo(6),
        by: "R. Shrestha",
        summary: "Created as an event window from 28 Aug",
      },
    ],
  },
  {
    id: WATCH_IDS.grocers,
    name: "UK grocers · category",
    kind: "subject",
    status: "active",
    window: null,
    entities: [ENTITIES[4]!, ENTITIES[5]!],
    usage: { brief: false, stories: 1, signals: 0 },
    health: {
      // Still marked active, silent for thirty-one hours, and two sources short.
      // This is the row the list exists to make impossible to miss.
      lastCollectedAt: hoursAgo(31),
      items7d: 418,
      independent7d: 96,
      sourcesExpected: 11,
      sourcesDelivering: 9,
    },
    updatedAt: daysAgo(88),
    updatedBy: "R. Shrestha",
    createdAt: daysAgo(402),
    createdBy: "A. Bhandari",
    query: {
      mode: "keyword",
      all: [],
      any: ["Greenfield Grocers", "Vale Foods", "UK grocery"],
      none: [],
      boolean: "",
      caseMode: "off",
    },
    scope: {
      channels: ["press", "blogs"],
      languages: ["en"],
      countries: [],
    },
    history: [
      { at: daysAgo(88), by: "R. Shrestha", summary: "Scope · dropped social" },
      {
        at: daysAgo(402),
        by: "A. Bhandari",
        summary: "Created as a standing subject",
      },
    ],
  },
  {
    id: WATCH_IDS.plantBased,
    name: "Plant-based range launch",
    kind: "event",
    status: "paused",
    window: { from: "2026-10-01", to: "2026-11-15" },
    entities: [ENTITIES[0]!],
    usage: { brief: false, stories: 0, signals: 0 },
    health: {
      // Never collected: the window has not opened yet. "Never" is a different
      // answer from "zero items", and both have to render.
      lastCollectedAt: null,
      items7d: 0,
      independent7d: 0,
      sourcesExpected: 11,
      sourcesDelivering: 0,
    },
    updatedAt: daysAgo(11),
    updatedBy: "A. Bhandari",
    createdAt: daysAgo(11),
    createdBy: "A. Bhandari",
    query: {
      mode: "keyword",
      all: ["Northwind"],
      any: ["plant-based", "plant based", "vegan range"],
      none: [],
      boolean: "",
      caseMode: "off",
    },
    scope: {
      channels: ["press", "social", "blogs", "video"],
      languages: ["en"],
      countries: ["GB"],
    },
    history: [
      {
        at: daysAgo(11),
        by: "A. Bhandari",
        summary: "Created, paused until the window opens",
      },
    ],
  },
  {
    id: WATCH_IDS.q1,
    name: "Q1 results",
    kind: "event",
    status: "archived",
    window: { from: "2026-01-05", to: "2026-02-28" },
    entities: [ENTITIES[0]!],
    usage: { brief: false, stories: 2, signals: 0 },
    health: {
      lastCollectedAt: daysAgo(187),
      items7d: 0,
      independent7d: 0,
      sourcesExpected: 9,
      sourcesDelivering: 0,
    },
    updatedAt: daysAgo(186),
    updatedBy: "K. Chaudhary",
    createdAt: daysAgo(243),
    createdBy: "K. Chaudhary",
    query: {
      mode: "keyword",
      all: ["Northwind"],
      any: ["Q1", "first quarter", "quarterly results"],
      none: [],
      boolean: "",
      caseMode: "match",
    },
    scope: { channels: ["press"], languages: ["en"], countries: ["GB"] },
    history: [
      {
        at: daysAgo(186),
        by: "K. Chaudhary",
        summary: "Archived · the window closed and the coverage stopped",
      },
      {
        at: daysAgo(243),
        by: "K. Chaudhary",
        summary: "Created as an event window",
      },
    ],
  },
];

/** The session's watches. Mutated by create, edit and the five verbs. */
const WATCHES = new Map<string, WatchDetail>(
  SEED.map((watch) => [watch.id, structuredClone(watch)]),
);

/** Insertion order, so a created watch appears where the server would put it. */
const ORDER: string[] = SEED.map((watch) => watch.id);

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function listWatchesFixture(params: WatchListParams): WatchListResult {
  const term = params.search.trim().toLowerCase();

  const filtered = ORDER.map((id) => WATCHES.get(id))
    .filter((watch): watch is WatchDetail => watch !== undefined)
    .filter((watch) => !params.status || watch.status === params.status)
    .filter((watch) => !params.kind || watch.kind === params.kind)
    // The scope the shell advertises: the name and the query's own terms.
    .filter((watch) => term.length === 0 || searchText(watch).includes(term));

  const sorted = sortWatches(filtered, params.ordering);
  const start = (params.page - 1) * params.pageSize;

  return {
    rows: sorted.slice(start, start + params.pageSize).map(toRow),
    total: sorted.length,
  };
}

export function getWatchFixture(id: string): WatchDetail {
  const watch = WATCHES.get(id);
  if (!watch) throw new Error(`NOT_FOUND: no watch with id ${id}`);
  return structuredClone(watch);
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export function createWatchFixture(values: WatchFormValues): WatchDetail {
  const id = slugify(values.name) || `watch-${ORDER.length + 1}`;
  const created: WatchDetail = {
    ...fromFormValues(values),
    id,
    // A new watch collects from its next run, not retroactively — so it has
    // never collected and nothing depends on it yet.
    status: "active",
    usage: { brief: false, stories: 0, signals: 0 },
    health: {
      lastCollectedAt: null,
      items7d: 0,
      independent7d: 0,
      sourcesExpected: 11,
      sourcesDelivering: 0,
    },
    createdAt: NOW.toISOString(),
    createdBy: "K. Chaudhary",
    updatedAt: NOW.toISOString(),
    updatedBy: "K. Chaudhary",
    history: [
      {
        at: NOW.toISOString(),
        by: "K. Chaudhary",
        summary:
          values.kind === "event"
            ? "Created as an event window"
            : "Created as a standing subject",
      },
    ],
  };

  WATCHES.set(id, created);
  ORDER.unshift(id);
  return structuredClone(created);
}

export function updateWatchFixture(
  id: string,
  values: WatchFormValues,
): WatchDetail {
  const watch = require_(id);
  const next: WatchDetail = {
    ...watch,
    ...fromFormValues(values),
    id: watch.id,
    status: watch.status,
    usage: watch.usage,
    health: watch.health,
    createdAt: watch.createdAt,
    createdBy: watch.createdBy,
    updatedAt: NOW.toISOString(),
    updatedBy: "K. Chaudhary",
    // The server decides what counts as a change. The stand-in writes one
    // honest line rather than pretending to diff.
    history: [
      { at: NOW.toISOString(), by: "K. Chaudhary", summary: "Edited" },
      ...watch.history,
    ],
  };

  WATCHES.set(id, next);
  return structuredClone(next);
}

export function pauseWatchFixture(id: string): WatchDetail {
  return transition(id, "paused", "Paused · collection stopped");
}

export function resumeWatchFixture(id: string): WatchDetail {
  return transition(id, "active", "Resumed · collecting from the next run");
}

export function archiveWatchFixture(id: string, reason: string): WatchDetail {
  return transition(id, "archived", `Archived · ${reason}`);
}

/** Restore lands on `paused`, never on `active` — collection is a second decision. */
export function restoreWatchFixture(id: string): WatchDetail {
  return transition(id, "paused", "Restored · paused until someone resumes it");
}

export function duplicateWatchFixture(id: string): WatchDetail {
  const source = require_(id);
  const copyId = `${source.id}-copy-${ORDER.length + 1}`;
  const copy: WatchDetail = {
    ...structuredClone(source),
    id: copyId,
    name: `Copy of ${source.name}`,
    // Paused: a duplicate that started collecting on creation would double-count
    // its subject against the original until somebody noticed.
    status: "paused",
    usage: { brief: false, stories: 0, signals: 0 },
    health: {
      lastCollectedAt: null,
      items7d: 0,
      independent7d: 0,
      sourcesExpected: source.health.sourcesExpected,
      sourcesDelivering: 0,
    },
    createdAt: NOW.toISOString(),
    createdBy: "K. Chaudhary",
    updatedAt: NOW.toISOString(),
    updatedBy: "K. Chaudhary",
    history: [
      {
        at: NOW.toISOString(),
        by: "K. Chaudhary",
        summary: `Duplicated from ${source.name}, paused`,
      },
    ],
  };

  WATCHES.set(copyId, copy);
  ORDER.unshift(copyId);
  return structuredClone(copy);
}

// ---------------------------------------------------------------------------
// The preview, and the entity lookup
// ---------------------------------------------------------------------------

const SOURCE_NAMES: Record<
  string,
  { name: string; kind: QueryPreview["bySource"][number]["kind"] }
> = {
  reuters: { name: "Reuters", kind: "original" },
  bbc: { name: "BBC News", kind: "original" },
  grocer: { name: "The Grocer", kind: "original" },
  yahoo: { name: "Yahoo News", kind: "syndicator" },
  "reddit-uk": { name: "r/unitedkingdom", kind: "social" },
  x: { name: "X", kind: "social" },
};

const SAMPLE_TITLES = [
  "Northwind widens chilled-range recall to three more lines",
  "Supermarket recall: what shoppers should do",
  "नर्थविन्ड फुड्सको उत्पादन फिर्ता",
  "Northwind shares steady despite recall",
  "Grocer of the year? Not this week",
  "Union calls for Leeds depot review",
  "Packaging supplier named in Northwind recall",
];

/**
 * What the query would have collected in the last seven days.
 *
 * Derived from the query and the scope so the panel actually reacts: more terms
 * and more channels collect more, an exclusion list takes some back, and a
 * one-channel scope says so. Everything is `seeded()` off the query text, so the
 * same query always previews the same numbers.
 */
export function previewQueryFixture(
  query: WatchQuery,
  scope: WatchScope,
): QueryPreview {
  const terms =
    query.mode === "boolean"
      ? query.boolean.split(/\s+/).filter(Boolean).length
      : query.all.length + query.any.length;

  if (terms === 0 || scope.channels.length === 0) {
    return {
      items7d: 0,
      independent7d: 0,
      bySource: [],
      sample: [],
      warnings: [],
    };
  }

  const random = seeded(
    hash(`${query.boolean}${query.all.join()}${query.any.join()}`),
  );
  const breadth = terms * scope.channels.length;
  const items = Math.round(40 + breadth * 37 * (0.6 + random()));
  const penalty = query.none.length * 0.06;
  const total = Math.max(0, Math.round(items * (1 - penalty)));
  const independent = Math.max(1, Math.round(total * (0.1 + random() * 0.12)));

  const bySource = SOURCE_IDS.slice(0, 5).map((id, index) => {
    const source = SOURCE_NAMES[id] ?? { name: id, kind: "original" as const };
    return {
      name: source.name,
      kind: source.kind,
      items: Math.max(1, Math.round((total / (index + 2)) * (0.5 + random()))),
    };
  });

  const sample = SAMPLE_TITLES.slice(0, 5).map((title, index) => ({
    title,
    sourceName: bySource[index % bySource.length]?.name ?? "Reuters",
    publishedAt: hoursAgo(3 + index * 9),
  }));

  return {
    items7d: total,
    independent7d: independent,
    bySource: bySource.sort((a, b) => b.items - a.items),
    sample,
    warnings: warningsFor(query, scope, total, independent),
  };
}

/**
 * The sentences worth saying before a query is saved.
 *
 * Each one names a way this query will quietly collect the wrong thing — the
 * failure the incumbent has no answer for, because it never shows the operator
 * what a saved search is about to do.
 */
function warningsFor(
  query: WatchQuery,
  scope: WatchScope,
  total: number,
  independent: number,
): string[] {
  const warnings: string[] = [];

  if (total > 4000) {
    warnings.push(
      "This collects more than four thousand items a week. Add a required term or narrow the scope, or the brief will be counting noise.",
    );
  }
  if (total > 0 && independent / total < 0.08) {
    warnings.push(
      `Only ${independent} of ${total} items are from original sources. The rest are the same stories carried again.`,
    );
  }
  if (scope.channels.length === 1) {
    warnings.push(
      `One channel only. Anything said about this subject outside ${scope.channels[0]} will not be collected.`,
    );
  }
  if (query.mode === "keyword" && query.all.length === 0) {
    warnings.push(
      "No required term. Every item that matches any one of the optional terms will be collected.",
    );
  }
  if (query.caseMode === "match") {
    warnings.push(
      "Match case is strict: a headline that shouts the name in capitals will not match a term typed in lower case.",
    );
  }

  return warnings;
}

/** At most ten, name-matched, the way a lookup endpoint would answer. */
export function searchEntitiesFixture(q: string): EntityRef[] {
  const term = q.trim().toLowerCase();
  if (term.length === 0) return [];
  return ENTITIES.filter((entity) =>
    entity.name.toLowerCase().includes(term),
  ).slice(0, 10);
}

/** Every entity the fixtures know, so the picker can label an already-chosen id. */
export function knownEntitiesFixture(): EntityRef[] {
  return ENTITIES;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function require_(id: string): WatchDetail {
  const watch = WATCHES.get(id);
  if (!watch) throw new Error(`NOT_FOUND: no watch with id ${id}`);
  return watch;
}

function transition(
  id: string,
  status: WatchDetail["status"],
  summary: string,
): WatchDetail {
  const watch = require_(id);
  const next: WatchDetail = {
    ...watch,
    status,
    updatedAt: NOW.toISOString(),
    updatedBy: "K. Chaudhary",
    history: [
      { at: NOW.toISOString(), by: "K. Chaudhary", summary },
      ...watch.history,
    ],
  };
  WATCHES.set(id, next);
  return structuredClone(next);
}

function toRow(watch: WatchDetail): Watch {
  const { query, scope, createdAt, createdBy, history, ...row } = watch;
  void query;
  void scope;
  void createdAt;
  void createdBy;
  void history;
  return row;
}

/** Name plus every query term — the scope the search box advertises. */
function searchText(watch: WatchDetail): string {
  return [
    watch.name,
    ...watch.query.all,
    ...watch.query.any,
    ...watch.query.none,
    watch.query.boolean,
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * `status,name` by default: active first, then alphabetical.
 *
 * A watch list is read to find one, not to see what moved — so recency, which is
 * right on the stories list, is the wrong default here.
 */
const STATUS_RANK: Record<WatchDetail["status"], number> = {
  active: 0,
  paused: 1,
  archived: 2,
};

function sortWatches(rows: WatchDetail[], ordering: string): WatchDetail[] {
  const descending = ordering.startsWith("-");
  const field = descending ? ordering.slice(1) : ordering;
  const sorted = [...rows];

  const by = (a: WatchDetail, b: WatchDetail): number => {
    switch (field) {
      case "name":
        return a.name.localeCompare(b.name);
      case "items7d":
        return a.health.items7d - b.health.items7d;
      case "lastCollectedAt":
        // Never collected sorts oldest — it is the extreme of "not recently".
        return (
          new Date(a.health.lastCollectedAt ?? 0).getTime() -
          new Date(b.health.lastCollectedAt ?? 0).getTime()
        );
      default:
        return (
          STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
          a.name.localeCompare(b.name)
        );
    }
  };

  sorted.sort((a, b) => (descending ? -by(a, b) : by(a, b)));
  return sorted;
}

function fromFormValues(
  values: WatchFormValues,
): Omit<
  WatchDetail,
  | "id"
  | "status"
  | "usage"
  | "health"
  | "createdAt"
  | "createdBy"
  | "updatedAt"
  | "updatedBy"
  | "history"
> {
  return {
    name: values.name.trim(),
    kind: values.kind,
    window:
      values.kind === "event" && values.windowFrom
        ? { from: values.windowFrom, to: values.windowTo }
        : null,
    entities: ENTITIES.filter((entity) => values.entityIds.includes(entity.id)),
    query: {
      mode: values.queryMode,
      all: values.all,
      any: values.any,
      none: values.none,
      boolean: values.boolean,
      caseMode: values.caseMode,
    },
    scope: {
      channels: values.channels,
      languages: values.languages,
      countries: values.countries,
    },
  };
}

/** The form values behind an existing watch, for the edit page's `initial`. */
export function toWatchFormValues(watch: WatchDetail): WatchFormValues {
  return {
    ...EMPTY_WATCH_FORM,
    name: watch.name,
    kind: watch.kind,
    windowFrom: watch.window?.from ?? null,
    windowTo: watch.window?.to ?? null,
    entityIds: watch.entities.map((entity) => entity.id),
    queryMode: watch.query.mode,
    all: watch.query.all,
    any: watch.query.any,
    none: watch.query.none,
    boolean: watch.query.boolean,
    caseMode: watch.query.caseMode,
    channels: watch.scope.channels,
    languages: watch.scope.languages,
    countries: watch.scope.countries,
  };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

/** A stable 32-bit hash, so a query always previews the same numbers. */
function hash(text: string): number {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}
