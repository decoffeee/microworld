"use client";

import { StatusBadge } from "./StatusBadge/index.js";
import type { StatusColumnOptions, StatusToneMap } from "./columns.types.js";
import type { DataTableShellColumn } from "../shells/DataTableShell/index.js";

/**
 * Turn a status vocabulary into filter-menu options.
 *
 * Exported because the same list belongs on a tab strip and in a form's select,
 * and re-typing it is how a label starts saying "Under classification" in one
 * place and "under_classification" in another.
 */
export function statusOptions<TStatus extends string>(
  tones: StatusToneMap<TStatus>,
): Array<{ label: string; value: string }> {
  return (Object.keys(tones) as TStatus[]).map((value) => ({
    label: tones[value].label,
    value,
  }));
}

/**
 * The status column, built once from the resource's status vocabulary.
 *
 * Consolidates the status-pill cell every list was hand-rolling. The badge, the
 * filter options, and any tab strip all read the same `tones` map, so a label
 * and its colour can only ever be changed in one place.
 *
 * The column is a report, never a control: it renders a `StatusBadge` and
 * nothing that responds to a click. Where a row needs a lifecycle action, that
 * belongs in `rowActionsColumn`, visually separated from the state it acts on
 * (.claude/DESIGN.md §1.9).
 *
 * ```ts
 * const COMPLAINT_TONES = {
 *   registered: { label: "Registered", color: "blue" },
 *   resolved:   { label: "Resolved",   color: "teal" },
 * } satisfies StatusToneMap<ComplaintStatus>;
 *
 * statusColumn<Complaint, ComplaintStatus>({
 *   accessor: "status",
 *   tones: COMPLAINT_TONES,
 *   filterable: true,
 * })
 * ```
 */
export function statusColumn<T extends object, TStatus extends string = string>(
  options: StatusColumnOptions<T, TStatus>,
): DataTableShellColumn<T> {
  const {
    accessor,
    title = "Status",
    tones,
    width = 170,
    filterable = false,
    emptyLabel,
  } = options;

  return {
    accessor,
    title,
    width,
    // `key` doubles as the server filter parameter name in server-query mode,
    // so it must stay the accessor rather than a prettier slug.
    key: accessor,
    ...(filterable
      ? { filter: { type: "select" as const, options: statusOptions(tones) } }
      : {}),
    render: (row: T) => (
      <StatusBadge<TStatus>
        emptyLabel={emptyLabel}
        tones={tones}
        value={row[accessor] as TStatus | null | undefined}
      />
    ),
  };
}
