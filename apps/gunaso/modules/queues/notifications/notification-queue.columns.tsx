"use client";

import Link from "next/link";

import { Anchor, Text } from "@peppermint/ui";
import {
  ChatTextIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  HashIcon,
} from "@peppermint/ui/icons";
import { statusColumn } from "@peppermint/admin";
import type { DataTableShellColumn } from "@peppermint/admin";

import { PURPOSE_LABELS, STATE_TONES } from "./notification-queue.constants";
import { formatRelativeTime } from "./notification-queue.utils";
import type { NotificationEvent } from "./notification-queue.types";

/**
 * The queue's decision columns, left to right by scan priority.
 *
 * "Which complaint, why was a message sent, who was it masked-addressed to,
 * did it go, and when" — the same order an operator scanning this table asks
 * the questions in. There is no actions column: nothing on this page mutates
 * a row, and sending a *new* notification is a page-level action, not a
 * per-row one (`Send a notification`, linking to `/notifications/new`).
 */

export const notificationQueueColumns: DataTableShellColumn<NotificationEvent>[] =
  [
    {
      accessor: "complaintPublicId",
      title: "Complaint",
      icon: HashIcon,
      width: 190,
      filter: { type: "text", placeholder: "GN-2083-…" },
      // Monospace and linked, matching the registry's own ID column — the
      // same identifier is being cross-referenced, so it should look
      // identical wherever it appears.
      render: (row) => (
        <Anchor
          component={Link}
          ff="monospace"
          fz={11}
          href={`/complaints/${row.complaintId}`}
        >
          {row.complaintPublicId}
        </Anchor>
      ),
    },
    {
      accessor: "purpose",
      title: "Purpose",
      icon: ChatTextIcon,
      render: (row) => <Text fz="xs">{PURPOSE_LABELS[row.purpose]}</Text>,
    },
    {
      accessor: "to",
      title: "To",
      icon: EnvelopeSimpleIcon,
      width: 170,
      // Always the masked form — see notification-queue.utils.ts. Monospace
      // so the asterisks and the surviving characters line up down the
      // column, which is what makes "same domain, different local part"
      // scannable at a glance.
      render: (row) => (
        <Text ff="monospace" fz={11}>
          {row.to}
        </Text>
      ),
    },
    // `statusColumn` owns `render`; it has no `icon` option to give it, so
    // the header glyph is skipped here rather than bolted on afterwards.
    statusColumn<NotificationEvent, NotificationEvent["state"]>({
      accessor: "state",
      title: "State",
      tones: STATE_TONES,
      width: 220,
      filterable: true,
    }),
    {
      accessor: "requestedAt",
      title: "When",
      icon: ClockIcon,
      width: 130,
      sortable: true,
      // Relative, not absolute — this is a live queue, not an archival
      // record. See the `requestedAt` doc comment in
      // notification-queue.types.ts.
      render: (row) => (
        <Text c="dimmed" fz="xs">
          {formatRelativeTime(row.requestedAt)}
        </Text>
      ),
    },
  ];
