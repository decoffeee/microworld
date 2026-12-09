"use client";

import Link from "next/link";

import type { DataTableShellColumn, RowAction } from "@peppermint/admin";
import { dateColumn, rowActionsColumn, statusColumn } from "@peppermint/admin";
import { Stack, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  FileIcon,
  FolderIcon,
  LightningIcon,
  UserIcon,
} from "@peppermint/ui/icons";

import { CopyableId } from "./components/copyable-id";
import { OUTCOME_TONES } from "./audit.constants";
import type { AuditEvent } from "./audit.types";

/**
 * The list page's one column set — `decisions.md` §6 / `audit` §"List Page"
 * fix the order: When → App → Action → Actor → Entity → Outcome. Every
 * column carries an icon (framework rule); `statusColumn`/`dateColumn` do not
 * accept one, so each is spread and the icon added after, same as
 * `catalogue/stock`'s `stock.columns.tsx`.
 *
 * **No `source` column** — since `audit` 1.2.0 every new event carries it,
 * but it is the emitting function's dotted path
 * (`inventory.services.publish_product`): a developer's detail, kept for the
 * event's detail view rather than the scan.
 */
export const AUDIT_COLUMNS: DataTableShellColumn<AuditEvent>[] = [
  {
    ...dateColumn<AuditEvent>({
      accessor: "created_at",
      // Never null on a stored event — unlike every other BS twin in this
      // app (`audit` §Deviations).
      bsAccessor: "created_at_bs",
      title: "When",
    }),
    icon: CalendarBlankIcon,
  },
  {
    accessor: "app_label",
    title: "App",
    icon: FolderIcon,
  },
  {
    accessor: "action",
    title: "Action",
    icon: LightningIcon,
    render: (row) => <ActionCell event={row} />,
  },
  {
    accessor: "actor_label",
    title: "Actor",
    icon: UserIcon,
    // Empty for system/ai actors (`audit` §Models) — an em dash names the
    // absence rather than leaving the cell looking unrendered.
    render: (row) => row.actor_label || "—",
  },
  {
    accessor: "entity_id",
    title: "Entity",
    icon: FileIcon,
    // `null` when the action is not scoped to one record.
    render: (row) =>
      row.entity_id ? <CopyableId value={row.entity_id} /> : "—",
  },
  {
    // `success` is a real boolean, not a string enum — see `audit.constants.ts`'s
    // `OUTCOME_TONES` docblock for why `statusColumn` still applies cleanly.
    ...statusColumn<AuditEvent, "true" | "false">({
      accessor: "success",
      title: "Outcome",
      tones: OUTCOME_TONES,
    }),
    icon: CheckCircleIcon,
  },
  rowActionsColumn<AuditEvent>({
    actions: [
      {
        key: "view",
        label: "View event",
        icon: <ArrowSquareOutIcon size={14} />,
        href: (row) => `/audit/${row.id}`,
      },
    ] satisfies RowAction<AuditEvent>[],
    linkComponent: Link,
  }),
];

/**
 * Stacked `action` + `entity_type`, with `summary` beneath **only when
 * present** — `audit` §4/§9: `summary` "is often empty", so it can never be
 * the row's only text, and `entity_type` is empty when the action is not
 * scoped to one record.
 */
function ActionCell({ event }: { event: AuditEvent }) {
  return (
    <Stack gap={0}>
      <Text fz="xs" fw={500}>
        {event.action}
        {event.entity_type ? ` · ${event.entity_type}` : ""}
      </Text>
      {event.summary ? (
        <Text c="dimmed" fz={10} lineClamp={1}>
          {event.summary}
        </Text>
      ) : null}
    </Stack>
  );
}
