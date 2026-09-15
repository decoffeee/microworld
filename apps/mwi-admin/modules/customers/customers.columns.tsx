"use client";

import Link from "next/link";

import {
  booleanColumn,
  dateColumn,
  statusColumn,
  type DataTableShellColumn,
} from "@peppermint/admin";
import { Anchor, Stack, Text } from "@peppermint/ui";
import {
  CalendarBlankIcon,
  CheckCircleIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  LightningIcon,
  PhoneIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";

import { ACTIVITY_EVENT_TONES } from "./customers.constants";
import {
  activityEventSubject,
  consentChangesFrom,
  genericMetadataEntries,
} from "./customers.utils";
import type { ActivityEventAdmin, CustomerAdminRow } from "./customers.types";

/**
 * The two column sets `decisions.md` §6 fixes for this module: the queue's
 * and the profile's activity timeline. Every column carries an icon
 * (framework rule); `statusColumn`/`dateColumn`/`booleanColumn` do not
 * accept one, so each is spread and the icon added after — same pattern as
 * `orders.columns.tsx` and `stock.columns.tsx`.
 */

/**
 * The queue. `name` leads and is the only link — the row's identity, and
 * what an operator scans for (`decisions.md` §6). `Access` is
 * `booleanColumn` with real words: **Active / Blocked, never Yes/No.**
 *
 * No `sortable` anywhere — §7 leaves the list's order unspecified and this
 * admin surface treats it as fixed server order, same reasoning as
 * `orders.columns.tsx`.
 */
export const CUSTOMER_COLUMNS: DataTableShellColumn<CustomerAdminRow>[] = [
  {
    accessor: "name",
    title: "Customer",
    icon: UsersIcon,
    render: (row) => (
      <Anchor component={Link} fz="xs" href={`/customers/${row.id}`}>
        {row.name || "—"}
      </Anchor>
    ),
  },
  {
    accessor: "email",
    title: "Email",
    icon: EnvelopeSimpleIcon,
  },
  {
    accessor: "phone",
    title: "Phone",
    icon: PhoneIcon,
  },
  {
    ...booleanColumn<CustomerAdminRow>({
      accessor: "is_active",
      title: "Access",
      trueLabel: "Active",
      falseLabel: "Blocked",
    }),
    icon: CheckCircleIcon,
  },
  {
    ...dateColumn<CustomerAdminRow>({
      accessor: "last_login_at",
      title: "Last seen",
      emptyLabel: "Never signed in",
      // `last_login_at` has no BS twin — a plain ISO string, so `dateColumn`'s
      // "rendered as given" default would show it unformatted (same reasoning
      // as `stock.columns.tsx`'s `LEDGER_COLUMNS`).
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: ClockIcon,
  },
  {
    ...dateColumn<CustomerAdminRow>({
      accessor: "created_at",
      title: "Joined",
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: CalendarBlankIcon,
  },
];

/**
 * The activity timeline, on the profile. Newest first — the server's own
 * order, so no `sortable` here either.
 *
 * `Detail` is one column carrying whatever a given `event_type` actually
 * has to show, built by `ActivityDetail` below: a consent change's
 * before/after pair first (the one documented `metadata` shape), then a
 * product name or search term for the events that have one, then any other
 * `metadata` entry as a plain key/value line — the requirements doc's
 * "anything else as a key/value list."
 */
export const ACTIVITY_COLUMNS: DataTableShellColumn<ActivityEventAdmin>[] = [
  {
    ...dateColumn<ActivityEventAdmin>({
      accessor: "created_at",
      title: "When",
      format: (value) =>
        formatGregorianDateTime(typeof value === "string" ? value : undefined),
    }),
    icon: CalendarBlankIcon,
  },
  {
    ...statusColumn<ActivityEventAdmin, ActivityEventAdmin["event_type"]>({
      accessor: "event_type",
      title: "Event",
      tones: ACTIVITY_EVENT_TONES,
    }),
    icon: LightningIcon,
  },
  {
    // `accessor` has to name a real field — the cell is fully custom-rendered
    // from the whole row via `ActivityDetail`, so the underlying value is
    // never read. `key` keeps its identity distinct from a future column
    // that legitimately shows `search_query`.
    accessor: "search_query",
    key: "detail",
    title: "Detail",
    render: (row) => <ActivityDetail event={row} />,
  },
];

/**
 * One timeline row's detail cell. Checked in order: a consent change's
 * before/after pairs, then the event-specific subject (`activityEventSubject`
 * — a product name or a search term), then any other `metadata` entry as a
 * plain line, then an em dash.
 */
function ActivityDetail({ event }: { event: ActivityEventAdmin }) {
  const changes = consentChangesFrom(event.metadata);

  if (changes.length > 0) {
    return (
      <Stack gap={2}>
        {changes.map((change) => (
          <Text fz="xs" key={change.field}>
            {change.field}: {String(change.from)} → {String(change.to)}
          </Text>
        ))}
      </Stack>
    );
  }

  const subject = activityEventSubject(event);
  if (subject !== "—") {
    return <Text fz="xs">{subject}</Text>;
  }

  const other = genericMetadataEntries(event.metadata);
  if (other.length > 0) {
    return (
      <Stack gap={2}>
        {other.map(([key, value]) => (
          <Text c="dimmed" fz="xs" key={key}>
            {key}: {String(value)}
          </Text>
        ))}
      </Stack>
    );
  }

  return (
    <Text c="dimmed" fz="xs">
      —
    </Text>
  );
}
