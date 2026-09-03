import type { Channel, SourceKind } from "@/modules/core/_shared/media.types";

/**
 * The Watches contract.
 *
 * A **watch** is the thing the collector runs on: a standing subject, or an
 * event with a window. It replaces what the incumbent calls a saved search, and
 * the promotion is the point — a saved search lives in the toolbar of a query
 * screen and is forgotten, while a watch is a first-class object every other
 * surface is *about*. The Brief is about one; a story is grouped under one; a
 * signal fires on one.
 *
 * No backend contract exists for Mojito, so these shapes are the frontend's
 * **proposal**, recorded as such in `docs/api-contracts/watches.md`. When the
 * real contract arrives, run `/sync-api mojito-app watches` and reconcile this
 * file against it — `watches.api.ts` is the only other place that has to move.
 *
 * Two rules shaped every type here:
 *
 * 1. **Numbers are numbers.** Nothing below is pre-formatted text; `lib/format.ts`
 *    renders it.
 * 2. **`null` means "not yet".** `lastCollectedAt: null` is a watch that has
 *    never collected, which is a different fact from one that collected zero
 *    items, and it reads as "never" rather than as a date.
 */

/** A standing subject, or one event with a window. */
export type WatchKind = "subject" | "event";

/**
 * Collecting, stopped, or put away.
 *
 * There is no deleted state and no hard delete. A watch is what every story and
 * signal under it points at; removing one would orphan the record of why those
 * exist. Archived stops collection and keeps the history.
 */
export type WatchStatus = "active" | "paused" | "archived";

/** How the query is written: three term lists, or one boolean expression. */
export type QueryMode = "keyword" | "boolean";

/**
 * How capitals are treated.
 *
 * `hybrid` is the one worth explaining: only the words the operator typed in
 * capitals must match case. It is what makes an acronym watchable without
 * dragging in the ordinary word it collides with.
 */
export type CaseMode = "off" | "match" | "hybrid";

export interface WatchQuery {
  mode: QueryMode;
  /** Every one of these must appear. */
  all: string[];
  /** At least one of these must appear. */
  any: string[];
  /** None of these may appear. */
  none: string[];
  /** The boolean expression, used when `mode` is `boolean`. */
  boolean: string;
  caseMode: CaseMode;
}

/** Where the collector looks. Empty `languages` / `countries` mean "any". */
export interface WatchScope {
  channels: Channel[];
  languages: string[];
  countries: string[];
}

/** A resolved thing in the world, not a string the query happened to match. */
export interface EntityRef {
  id: string;
  name: string;
  kind: "organization" | "person" | "product" | "place";
  /** ISO 3166-1 alpha-2, or `null` where the entity has no home. */
  country: string | null;
}

/** ISO dates. Only a watch of kind `event` has one. `to: null` is still open. */
export interface WatchWindow {
  from: string;
  to: string | null;
}

/**
 * What depends on this watch — the "changing this affects N things" count.
 *
 * Server-computed. The frontend never counts dependents itself: it holds one
 * page of one list and would under-report, which on an impact warning is worse
 * than saying nothing.
 */
export interface WatchUsage {
  brief: boolean;
  stories: number;
  signals: number;
}

/** Is it still collecting, and is it collecting everything it should? */
export interface WatchHealth {
  /** `null` when it has never collected. */
  lastCollectedAt: string | null;
  items7d: number;
  /** Items from original sources only — the honest count. */
  independent7d: number;
  sourcesExpected: number;
  sourcesDelivering: number;
}

/** One row of the list. A plain interface — the shells constrain `T extends object`. */
export interface Watch {
  id: string;
  name: string;
  kind: WatchKind;
  status: WatchStatus;
  /** `null` for a standing subject. */
  window: WatchWindow | null;
  entities: EntityRef[];
  usage: WatchUsage;
  health: WatchHealth;
  updatedAt: string;
  updatedBy: string;
}

/** One line of the audit trail: "Query · added 'Northwind recall'". */
export interface WatchChange {
  at: string;
  by: string;
  summary: string;
}

/** The list row plus everything the view page shows. */
export interface WatchDetail extends Watch {
  query: WatchQuery;
  scope: WatchScope;
  createdAt: string;
  createdBy: string;
  /** Newest first. */
  history: WatchChange[];
}

/**
 * The form's value shape.
 *
 * Flat, and separate from `WatchDetail` on purpose: a form field is one control,
 * and `window.from` as a nested path would make the schema and every
 * `getInputProps` call read around a structure the operator never sees.
 *
 * The index signature is `FormWrapper<T>`'s requirement, and the `Values` suffix
 * is what exempts it from the domain-row rule — `Watch` above must never grow
 * one.
 */
export interface WatchFormValues extends Record<string, unknown> {
  name: string;
  kind: WatchKind;
  /** ISO dates, and only meaningful when `kind` is `event`. */
  windowFrom: string | null;
  windowTo: string | null;
  entityIds: string[];
  queryMode: QueryMode;
  all: string[];
  any: string[];
  none: string[];
  boolean: string;
  caseMode: CaseMode;
  channels: Channel[];
  languages: string[];
  countries: string[];
}

export interface WatchListParams {
  page: number;
  pageSize: number;
  search: string;
  /** DRF ordering; a `-` prefix descends. */
  ordering: string;
  status?: WatchStatus;
  kind?: WatchKind;
}

export interface WatchListResult {
  rows: Watch[];
  total: number;
}

/**
 * What a query would have collected — the check before saving.
 *
 * The incumbent's most expensive failure is a saved search nobody ever tested:
 * it collects the wrong thing quietly for a month and every figure downstream is
 * wrong with it. This is the answer, and it runs against the query **and** the
 * scope, because either can be what is wrong.
 */
export interface QueryPreview {
  items7d: number;
  independent7d: number;
  bySource: { name: string; kind: SourceKind; items: number }[];
  sample: { title: string; sourceName: string; publishedAt: string }[];
  /** Sentences, rendered verbatim. Empty when there is nothing to warn about. */
  warnings: string[];
}
