"use client";

import Link from "next/link";

import type { DataTableShellColumn, RowAction } from "@peppermint/admin";
import { dateColumn, rowActionsColumn, statusColumn } from "@peppermint/admin";
import { Stack, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  BarcodeIcon,
  CalendarBlankIcon,
  CircleHalfIcon,
  HashIcon,
  NoteIcon,
  PackageIcon,
  PulseIcon,
  ScalesIcon,
  StackIcon,
  UserIcon,
} from "@peppermint/ui/icons";

import { Delta } from "@/components";
import { formatGregorianDateTime } from "@/lib/bs";

import {
  AVAILABILITY_TONES,
  REASON_TONES,
  SYSTEM_ACTOR_LABEL,
} from "./stock.constants";
import type {
  Availability,
  LowStockVariant,
  StockMovement,
  StockReason,
} from "./stock.types";

/**
 * The two column sets `decisions.md` §6 fixes for this module. Every column
 * carries an icon (framework rule); `statusColumn`/`dateColumn` do not
 * accept one, so each is spread and the icon added after.
 */

/**
 * The low-stock queue. `onRecordMovement` is threaded in rather than baked
 * into a module-scope constant, because the row action opens a modal owned
 * by the page, not by this file.
 */
export function buildLowStockColumns(
  onRecordMovement: (row: LowStockVariant) => void,
): DataTableShellColumn<LowStockVariant>[] {
  const actions: RowAction<LowStockVariant>[] = [
    {
      key: "record-movement",
      label: "Record movement…",
      icon: <PulseIcon size={14} />,
      onClick: (row) => onRecordMovement(row),
    },
    {
      key: "ledger",
      label: "Ledger",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `/catalogue/stock/${row.id}`,
    },
  ];

  return [
    {
      accessor: "product_name",
      title: "Product",
      icon: PackageIcon,
    },
    {
      accessor: "name_suffix",
      title: "Variant",
      icon: BarcodeIcon,
      render: (row) => (
        <Stack gap={0}>
          <Text size="sm">{row.name_suffix || "—"}</Text>
          <Text c="dimmed" size="xs">
            {row.sku}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "stock_cached",
      title: "On hand",
      icon: StackIcon,
    },
    {
      accessor: "low_stock_threshold",
      title: "Threshold",
      icon: HashIcon,
    },
    {
      ...statusColumn<LowStockVariant, Availability>({
        accessor: "availability",
        title: "Availability",
        tones: AVAILABILITY_TONES,
      }),
      icon: CircleHalfIcon,
    },
    rowActionsColumn<LowStockVariant>({ actions, linkComponent: Link }),
  ];
}

/** The ledger — one variant's movements, newest first. Static: no row action. */
export const LEDGER_COLUMNS: DataTableShellColumn<StockMovement>[] = [
  {
    ...dateColumn<StockMovement>({
      accessor: "created_at",
      title: "When",
      // `created_at` has no BS twin (unlike `orders`/`audit`) — it is a raw
      // ISO string, so `dateColumn`'s default "rendered as given" would show
      // it unformatted. `format` is exactly the escape hatch for that case.
      // Wrapped rather than passed directly: `format` is typed
      // `(value: unknown) => ReactNode`, and `formatGregorianDateTime` only
      // accepts a string (or null/undefined).
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: CalendarBlankIcon,
  },
  {
    accessor: "quantity",
    title: "Change",
    icon: PulseIcon,
    render: (row) => <Delta bad={row.quantity < 0} value={row.quantity} />,
  },
  {
    // Server-computed, correct on any page and under any filter
    // (`inventory` §8) — never a client-side running total.
    accessor: "balance_after",
    title: "Balance",
    icon: ScalesIcon,
  },
  {
    ...statusColumn<StockMovement, StockReason>({
      accessor: "reason",
      title: "Reason",
      tones: REASON_TONES,
    }),
    icon: PulseIcon,
  },
  {
    accessor: "reference",
    title: "Reference",
    icon: HashIcon,
    render: (row) => row.reference || "—",
  },
  {
    accessor: "note",
    title: "Note",
    icon: NoteIcon,
    render: (row) => row.note || "—",
  },
  {
    accessor: "created_by_username",
    title: "By",
    icon: UserIcon,
    // `inventory` §4: `null` on an order-driven row — render "System", never
    // blank, or a sale looks like it happened by itself with no explanation.
    render: (row) => row.created_by_username ?? SYSTEM_ACTOR_LABEL,
  },
];
