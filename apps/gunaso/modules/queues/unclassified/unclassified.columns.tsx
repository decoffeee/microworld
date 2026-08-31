"use client";

import Link from "next/link";

import { Anchor, Text } from "@peppermint/ui";
import {
  HashIcon,
  HourglassMediumIcon,
  ListChecksIcon,
  TextAaIcon,
} from "@peppermint/ui/icons";
import {
  dateColumn,
  rowActionsColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";

import { formatWaiting } from "./unclassified.constants";
import type { UnclassifiedComplaint } from "./unclassified.types";

/**
 * The queue's decision columns, in wireframe order.
 *
 * There are only four, and deliberately no more (DESIGN.md §1.6): the queue's
 * one question is "which of these do I classify next," and Complaint ID,
 * Title, Registered, and Waiting are exactly what that question needs. No
 * status column — the queue is already the "awaiting classification" view, so
 * a status badge here would repeat the page's own title back at the operator.
 * No description, no complainant — see `unclassified.tsx`'s module doc.
 */

export const unclassifiedColumns: DataTableShellColumn<UnclassifiedComplaint>[] =
  [
    {
      accessor: "publicId",
      title: "Complaint ID",
      icon: HashIcon,
      width: 190,
      filter: { type: "text", placeholder: "GN-2083-…" },
      // Monospace for the same reason as the registry: this ID is read aloud
      // down a phone line and transcribed back.
      render: (row) => (
        <Text ff="monospace" fz={11}>
          {row.publicId}
        </Text>
      ),
    },
    {
      accessor: "title",
      title: "Title",
      icon: TextAaIcon,
      filter: { type: "text", placeholder: "Title fragment" },
      // The title leads to the classification form, not the read-only
      // workspace view — classifying is the entire reason this queue exists,
      // so the row's target is the form, one click away.
      render: (row) => (
        <Anchor
          component={Link}
          fz="xs"
          href={`/complaints/${row.id}/classification`}
          lineClamp={2}
        >
          {row.title}
        </Anchor>
      ),
    },
    // `dateColumn` doesn't take an `icon` — the shell's date filter type
    // carries its own glyph — so the Registered column renders without one,
    // same as every other `dateColumn` call site in this codebase.
    dateColumn<UnclassifiedComplaint>({
      accessor: "registeredAtAd",
      bsAccessor: "registeredAtBs",
      title: "Registered",
      // Never null in this queue — a draft is never admitted (see
      // `unclassified.fixtures.ts`) — but `dateColumn` still needs a label for
      // the type it declares.
      emptyLabel: "Not registered",
      filterable: true,
    }),
    {
      accessor: "ageDays",
      title: "Waiting",
      icon: HourglassMediumIcon,
      width: 110,
      // Not `sortable` — the queue's one sort (oldest first) is the server's
      // membership rule, not a client-adjustable column sort, and a lever
      // that silently did nothing would be worse than no lever.
      render: (row) => <Text fz="xs">{formatWaiting(row.ageDays)}</Text>,
    },
  ];

const unclassifiedActions: RowAction<UnclassifiedComplaint>[] = [
  {
    key: "classify",
    label: "Classify",
    icon: <ListChecksIcon aria-label="Classify" size={14} />,
    href: (row) => `/complaints/${row.id}/classification`,
  },
];

/**
 * The row-action column. Kept separate from `unclassifiedColumns` so
 * `unclassified.tsx` can spread the two — `rowActionsColumn` returns a fresh
 * object per call, and a page rendering it inline would churn the shell's
 * memoised column mapping (`usage-doc/admin/DataTableShell.md`).
 */
export const unclassifiedActionColumn = rowActionsColumn<UnclassifiedComplaint>(
  {
    actions: unclassifiedActions,
    linkComponent: Link,
  },
);
