"use client";

import Link from "next/link";

import { Anchor, Stack, Text } from "@peppermint/ui";
import { dateColumn, rowActionsColumn, statusColumn } from "@peppermint/admin";
import type { DataTableShellColumn, RowAction } from "@peppermint/admin";
import { ArrowSquareOutIcon, FileIcon, HashIcon } from "@peppermint/ui/icons";

import { SCAN_STATE_TONES, formatWaiting } from "./scanning-queue.constants";
import { formatFileSize } from "./scanning-queue.utils";
import type { ScanQueueFile } from "./scanning-queue.types";

/**
 * The scanning queue's columns, left to right by scan priority: which file,
 * on which complaint, since when, how long has it waited, and what stage is
 * it in. There is no standalone size or type column — the operator's
 * question here is never "what kind of file is this", it is "why can't I
 * open it", and the State column already answers that. Size rides as a
 * dimmed caption under the filename, for the rare case it explains a slow
 * upload, not as a sortable fact of its own.
 */

export const scanningQueueColumns: DataTableShellColumn<ScanQueueFile>[] = [
  {
    accessor: "originalFilename",
    title: "File",
    icon: FileIcon,
    filter: { type: "text", placeholder: "File name" },
    // The filename is rendered exactly as uploaded, Devanagari included, and
    // never truncated or transliterated — `wordBreak` wraps a long name
    // instead of clipping it, so the row grows rather than losing characters
    // that would make the file unrecognisable. The size caption underneath
    // parses `sizeBytes` (a string over the wire — see `scanning-queue.utils`)
    // rather than trusting it pre-formatted.
    render: (row) => (
      <Stack gap={0}>
        <Text ff="monospace" fz="xs" style={{ wordBreak: "break-word" }}>
          {row.originalFilename}
        </Text>
        <Text c="dimmed" fz={10}>
          {formatFileSize(row.sizeBytes)}
        </Text>
      </Stack>
    ),
  },
  {
    accessor: "complaintPublicId",
    title: "Complaint",
    icon: HashIcon,
    width: 190,
    filter: { type: "text", placeholder: "GN-2083-…" },
    // Same dictation-safe monospace treatment as the registry's own ID
    // column, and the same destination — the complaint's attachment list, not
    // the workspace, because that is the page this file's context lives on.
    render: (row) => (
      <Anchor
        component={Link}
        ff="monospace"
        fz={11}
        href={`/complaints/${row.complaintId}/attachments`}
      >
        {row.complaintPublicId}
      </Anchor>
    ),
  },
  dateColumn<ScanQueueFile>({
    accessor: "uploadedAtAd",
    bsAccessor: "uploadedAtBs",
    title: "Uploaded",
    emptyLabel: "No upload date",
  }),
  {
    accessor: "waitingDays",
    title: "Waiting",
    width: 110,
    sortable: true,
    render: (row) => <Text fz="xs">{formatWaiting(row.waitingDays)}</Text>,
  },
  statusColumn<ScanQueueFile, ScanQueueFile["status"]>({
    accessor: "status",
    tones: SCAN_STATE_TONES,
  }),
];

/**
 * The queue's one row action — **Open**, to the attachment's own page.
 *
 * Not a release or approve control: there is none here, on purpose. This
 * queue reports; only an administrator, on `/attachments/{id}`, can record a
 * verdict. `Open` exists so an operator with an urgent file can escalate it
 * directly, not so they can clear it themselves.
 */
const scanningQueueActions: RowAction<ScanQueueFile>[] = [
  {
    key: "open",
    label: "Open",
    icon: <ArrowSquareOutIcon size={14} />,
    href: (row) => `/attachments/${row.id}`,
  },
];

export const scanningQueueActionsColumn = rowActionsColumn<ScanQueueFile>({
  actions: scanningQueueActions,
  linkComponent: Link,
});
