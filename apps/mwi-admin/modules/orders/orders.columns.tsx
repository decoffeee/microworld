"use client";

import {
  dateColumn,
  statusColumn,
  type DataTableShellColumn,
} from "@peppermint/admin";
import Link from "next/link";

import { Anchor, Stack, Text } from "@peppermint/ui";
import {
  CalendarBlankIcon,
  CreditCardIcon,
  HashIcon,
  PulseIcon,
  ReceiptIcon,
  TagIcon,
  TrayIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

import { formatMoney } from "@/lib/money";

import {
  CHANNEL_TONES,
  ORDER_STATUS_TONES,
  PAYMENT_STATUS_TONES,
} from "./orders.constants";
import type { OrderAdminRow } from "./orders.types";

/**
 * The queue's columns — derived from the common decision, not the row's schema.
 *
 * `.claude/DESIGN.md` Layer 2: identity, then the load-bearing statuses, then
 * the money, then the size, then when, then how it arrived. That order is the
 * scan order, and the strong left edge carries identity.
 *
 * ## `order_number` leads, and it is only ever text
 *
 * It is what a customer reads down the phone. And §9 is explicit that **no
 * endpoint fetches an order by it** — it is a search term, not an address — so
 * the row click routes by UUID and this cell never becomes a link.
 *
 * Mono, because a fixed-width number in a column of them lines up, and reading
 * one back to a caller is character-by-character work.
 *
 * ## Two status columns, because two things can be wrong independently
 *
 * An order can be `delivered` and `unpaid`, or `cancelled` and `paid`. Either
 * pairing needs a human. Collapsing them into one "state" column would hide
 * exactly the combinations worth finding.
 *
 * ## No `sortable` anywhere
 *
 * **No admin list in this backend takes an ordering param.** The queue is
 * newest-first, fixed (§3). A sortable header that silently does nothing is
 * worse than a static one.
 */
export const ORDER_COLUMNS: DataTableShellColumn<OrderAdminRow>[] = [
  {
    accessor: "order_number",
    title: "Order",
    icon: ReceiptIcon,
    width: 150,
    // A link, because the number *is* the identity and that is what an
    // operator points at. It routes by **UUID** — §9 is explicit that no
    // endpoint fetches an order by its number.
    render: (row) => (
      <Anchor
        component={Link}
        ff="var(--font-mono)"
        fz="xs"
        href={`/orders/${row.id}`}
      >
        {row.order_number}
      </Anchor>
    ),
  },
  {
    accessor: "customer_name",
    title: "Customer",
    icon: UsersIcon,
    // Stacked: the name is what staff recognise, the email is what they search
    // and what identifies the account. Two lines rather than two columns,
    // because they are one fact about one person.
    render: (row) => (
      <Stack gap={0}>
        <Text fz="xs">{row.customer_name || "—"}</Text>
        <Text c="dimmed" fz={10}>
          {row.customer_email}
        </Text>
      </Stack>
    ),
  },
  {
    ...statusColumn<OrderAdminRow, OrderAdminRow["status"]>({
      accessor: "status",
      title: "Status",
      tones: ORDER_STATUS_TONES,
      // The tab strip already filters by status, so the column's own picker
      // would be a second control for one question.
      filterable: false,
    }),
    icon: PulseIcon,
  },
  {
    ...statusColumn<OrderAdminRow, OrderAdminRow["payment_status"]>({
      accessor: "payment_status",
      title: "Payment",
      tones: PAYMENT_STATUS_TONES,
      // This one *is* filterable — it is the second axis of the queue, and
      // there is no tab strip for it.
      filterable: true,
    }),
    icon: CreditCardIcon,
  },
  {
    accessor: "grand_total",
    title: "Total",
    icon: TagIcon,
    width: 130,
    // Right-aligned: a column of amounts is compared by its last digit, and
    // `formatMoney` renders lakh grouping, so the widths differ.
    textAlign: "right",
    render: (row) => (
      <Text ff="var(--font-mono)" fz="xs">
        {formatMoney(row.grand_total)}
      </Text>
    ),
  },
  {
    accessor: "item_count",
    title: "Lines",
    icon: HashIcon,
    width: 80,
    textAlign: "right",
  },
  {
    ...dateColumn<OrderAdminRow>({
      accessor: "placed_at",
      // The BS twin leads, and the Gregorian date sits under it — the operator
      // reckons in BS, every other system quotes back the Gregorian one.
      bsAccessor: "placed_at_bs",
      title: "Placed",
    }),
    icon: CalendarBlankIcon,
  },
  {
    ...statusColumn<OrderAdminRow, OrderAdminRow["channel"]>({
      accessor: "channel",
      title: "Came in",
      tones: CHANNEL_TONES,
      filterable: false,
    }),
    icon: TrayIcon,
  },
];
