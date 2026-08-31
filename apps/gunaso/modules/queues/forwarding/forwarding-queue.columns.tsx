"use client";

import Link from "next/link";

import { rowActionsColumn, statusColumn } from "@peppermint/admin";
import type { DataTableShellColumn, RowAction } from "@peppermint/admin";
import { Stack, Text } from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  ArrowSquareOutIcon,
  BuildingsIcon,
  ClockIcon,
  HashIcon,
} from "@peppermint/ui/icons";
import { formatRelative } from "@peppermint/utils";

import { STATE_TONES } from "./forwarding-queue.constants";
import type { ForwardingEvent } from "./forwarding-queue.types";

/**
 * The queue's columns, left to right by scan priority (DESIGN.md Layer 2):
 * which complaint, going where, how many tries, what happened, what state,
 * how long has it waited. `State` renders through `statusColumn` — a report,
 * never a control — because retrying is an administrator's decision, not a
 * button this table offers (UC-011); see `forwarding-queue.tsx`.
 *
 * There is no `HashIcon` link to the complaint's own workspace. The row's one
 * destination is the queue-event detail, reached through the row-actions
 * column at the end — a second target on the same row would leave the
 * operator guessing which click goes where.
 */

/** `ClockIcon` doubles for "not yet attempted" and a real elapsed time — the label always disambiguates. */
function NotYetAttempted() {
  return (
    <Text c="dimmed" fz="xs">
      Not attempted yet
    </Text>
  );
}

/**
 * The one row action this table offers. There is deliberately no "Try
 * again" here — retrying is an administrator act performed from the console,
 * not a staff control (UC-011), so the control is **absent**, never disabled.
 */
const FORWARDING_ROW_ACTIONS: RowAction<ForwardingEvent>[] = [
  {
    key: "open",
    label: "Open",
    icon: <ArrowSquareOutIcon size={14} />,
    href: (row) => `/forwarding/${row.eventId}`,
  },
];

export const forwardingQueueColumns: DataTableShellColumn<ForwardingEvent>[] = [
  {
    accessor: "complaintPublicId",
    title: "Complaint",
    icon: HashIcon,
    width: 210,
    filter: { type: "text", placeholder: "GN-2083-…" },
    render: (row) => (
      <Stack gap={0}>
        <Text ff="monospace" fz={11}>
          {row.complaintPublicId}
        </Text>
        <Text c="dimmed" fz={10} lineClamp={1}>
          {row.complaintTitle}
        </Text>
      </Stack>
    ),
  },
  {
    accessor: "destinationNameEn",
    title: "Destination",
    icon: BuildingsIcon,
    filter: { type: "text", placeholder: "Body name" },
    render: (row) => <Text fz="xs">{row.destinationNameEn}</Text>,
  },
  {
    accessor: "attempts",
    title: "Attempts",
    icon: ArrowClockwiseIcon,
    width: 100,
    textAlign: "center",
    render: (row) => (
      <Text fz="xs">
        {row.attempts} of {row.maxAttempts}
      </Text>
    ),
  },
  {
    accessor: "lastOutcome",
    title: "Last outcome",
    width: 300,
    render: (row) => {
      if (!row.lastOutcome) return <NotYetAttempted />;
      return (
        <Stack gap={2}>
          <Text fz="xs">{row.lastOutcome}</Text>
          {/* The load-bearing note (UC-011): a retry re-sends to the frozen
                address resolved at handoff time, so an address rejection
                cannot be fixed by retrying — only by an administrator
                correcting the directory, then cancelling and redrafting. */}
          {row.state === "gave_up" &&
            row.lastOutcomeKind === "address_rejected" && (
              <Text c="dimmed" fz={10}>
                Address rejected outright — retrying resends to this same frozen
                address. An administrator must correct the directory, then this
                handoff is cancelled and redrafted.
              </Text>
            )}
          {/* The other load-bearing note: acceptance is not confirmation of
                reading or action. Rendered right beside the evidence for it,
                not just in the state badge's hover tooltip. */}
          {row.state === "sent" && (
            <Text c="dimmed" fz={10}>
              Accepted by a mail server — not confirmation it was opened, read,
              or acted on.
            </Text>
          )}
        </Stack>
      );
    },
  },
  statusColumn<ForwardingEvent, ForwardingEvent["state"]>({
    accessor: "state",
    title: "State",
    tones: STATE_TONES,
    filterable: true,
  }),
  {
    accessor: "queuedAt",
    title: "Queued",
    icon: ClockIcon,
    width: 150,
    sortable: true,
    render: (row) => (
      <Stack gap={0}>
        <Text fz="xs">{formatRelative(row.queuedAt)}</Text>
        {row.state === "retrying" && row.nextAttemptAt && (
          <Text c="dimmed" fz={10}>
            Next {formatRelative(row.nextAttemptAt)}
          </Text>
        )}
      </Stack>
    ),
  },
  rowActionsColumn<ForwardingEvent>({
    linkComponent: Link,
    actions: FORWARDING_ROW_ACTIONS,
  }),
];
