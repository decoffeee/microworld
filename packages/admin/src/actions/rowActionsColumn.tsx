"use client";

import type { ElementType } from "react";

import { RowActionsMenu } from "./RowActionsMenu/index.js";
import type { RowAction } from "./RowActionsMenu/index.js";
import type { DataTableShellColumn } from "../shells/DataTableShell/index.js";

export interface RowActionsColumnOptions<T extends object> {
  actions: RowAction<T>[];
  /** Column header. Empty by default — a header over a dots menu says nothing. */
  title?: string;
  width?: number;
  ariaLabel?: string;
  linkComponent?: ElementType;
}

/**
 * The trailing actions column.
 *
 * Pinned to the right at a fixed narrow width and excluded from the column
 * picker's usefulness by having no title: the header cell over a dots menu would
 * label a control, not a field.
 *
 * Placement is the safety argument. Actions live at the far end of the row,
 * away from the identity column the eye scans and the status column it reads,
 * so a mis-click during a scan lands on nothing (.claude/DESIGN.md §1.5, §1.9).
 */
export function rowActionsColumn<T extends object>(
  options: RowActionsColumnOptions<T>,
): DataTableShellColumn<T> {
  const { actions, title = "", width = 56, ariaLabel, linkComponent } = options;

  return {
    accessor: "__actions",
    key: "__actions",
    title,
    width,
    textAlign: "right",
    // Never hidden by the column picker: hiding the actions column is a way to
    // lose every per-row act with no way to discover they existed.
    defaultVisible: true,
    render: (row: T) => (
      <RowActionsMenu<T>
        actions={actions}
        ariaLabel={ariaLabel}
        linkComponent={linkComponent}
        record={row}
      />
    ),
  };
}
