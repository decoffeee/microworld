import type { ReactNode } from "react";

import type { MantineColor } from "@peppermint/ui";

import type { DataTableShellColumn } from "../shells/DataTableShell/index.js";

/**
 * One status value's presentation: what it is called, and what colour carries it.
 *
 * Colour is never the only channel (.claude/DESIGN.md Part 6) — the label always
 * renders beside it, so a status is readable in greyscale and to a screen reader
 * without the colour meaning anything on its own.
 */
export interface StatusToneEntry {
  label: string;
  color: MantineColor;
  /** Optional longer sentence, surfaced as the badge's `title`. */
  description?: string;
}

/**
 * The status vocabulary for one resource, keyed by the API's raw enum value.
 *
 * Written once per module and shared by the badge, the column, and the filter
 * options, so a status can never be spelled one way in a cell and another in a
 * picker.
 */
export type StatusToneMap<TStatus extends string = string> = Record<
  TStatus,
  StatusToneEntry
>;

export interface StatusColumnOptions<
  T extends object,
  TStatus extends string = string,
> {
  /** Row key holding the raw status value. */
  accessor: keyof T & string;
  /** Column header. Defaults to `"Status"`. */
  title?: string;
  tones: StatusToneMap<TStatus>;
  width?: number | string;
  /**
   * Add the status picker to the filter menu, built from `tones` so the options
   * can never drift from the labels rendered in the cells.
   *
   * The picker takes a single value: two statuses are two requests merged by the
   * caller, never one request with a repeated parameter.
   */
  filterable?: boolean;
  /** Rendered when the value is null, undefined, or not in `tones`. */
  emptyLabel?: string;
}

export interface DateColumnOptions<T extends object> {
  /** Row key holding the primary (Gregorian) date. */
  accessor: keyof T & string;
  title: string;
  /**
   * Row key holding the Bikram Sambat rendering of the same instant.
   *
   * When set the cell becomes two lines with **BS leading** — staff work in BS,
   * and the Gregorian date sits under it because that is the one every other
   * system quotes back. Both lines describe one instant; they are never two
   * different dates.
   */
  bsAccessor?: keyof T & string;
  width?: number | string;
  /** Add a date picker to the filter menu. */
  filterable?: boolean;
  /**
   * Rendered when the value is absent. An absence is a fact — "not registered",
   * "never signed in" — so say which one rather than printing a blank cell.
   */
  emptyLabel?: string;
  /**
   * Formats the primary value for display. Defaults to the raw string, because
   * this codebase receives dates pre-formatted by the API alongside their BS
   * companion, and re-parsing an ISO string in the browser silently shifts it
   * into the viewer's timezone.
   */
  format?: (value: unknown) => ReactNode;
}

export interface BooleanColumnOptions<T extends object> {
  accessor: keyof T & string;
  title: string;
  /** Label for `true`. Defaults to `"Yes"`. */
  trueLabel?: string;
  /** Label for `false`. Defaults to `"No"`. */
  falseLabel?: string;
  /** Rendered for null/undefined. Defaults to an em dash. */
  unknownLabel?: string;
  width?: number | string;
  filterable?: boolean;
  /**
   * When true the cell renders a tick / cross icon beside the word.
   *
   * The word is never dropped: an icon alone makes the column unreadable to a
   * screen reader and ambiguous in a scan.
   */
  withIcon?: boolean;
}

export type ColumnFactory<T extends object> = DataTableShellColumn<T>;
