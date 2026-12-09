import Link from "next/link";

import {
  StatusBadge,
  rowActionsColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import { Anchor, Stack, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  CalendarBlankIcon,
  FileTextIcon,
  PulseIcon,
} from "@peppermint/ui/icons";

import { formatBs, formatGregorian } from "@/lib/bs";

import { PAGE_STATE_TONES } from "./policy-pages.constants";
import type { PageAdminRow } from "./policy-pages.types";
import { pageState } from "./policy-pages.utils";

/**
 * The list columns — `content.md` order: the page and its address, whether
 * shoppers can read it, what date they see, then the row menu. Every column
 * carries an icon; none is `sortable` (the list has a fixed server order, no
 * `ordering` param).
 */
export function buildPolicyPageColumns(actions: {
  onTogglePublish: (row: PageAdminRow) => void;
  onDelete: (row: PageAdminRow) => void;
}): DataTableShellColumn<PageAdminRow>[] {
  const rowActions: RowAction<PageAdminRow>[] = [
    {
      key: "open",
      label: "Open",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `/storefront/pages/${row.id}`,
    },
    {
      key: "publish",
      label: (row) => (row.is_published ? "Unpublish" : "Publish"),
      onClick: (row) => actions.onTogglePublish(row),
    },
    {
      key: "delete",
      label: "Delete…",
      destructive: true,
      onClick: (row) => actions.onDelete(row),
    },
  ];

  return [
    {
      accessor: "title",
      title: "Page",
      icon: FileTextIcon,
      sortable: false,
      render: (row) => (
        <Stack gap={0}>
          <Anchor
            component={Link}
            fw={500}
            href={`/storefront/pages/${row.id}`}
            size="sm"
          >
            {row.title}
          </Anchor>
          <Text c="dimmed" ff="var(--font-mono)" size="xs">
            /pages/{row.slug}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "is_published",
      title: "State",
      icon: PulseIcon,
      key: "state",
      render: (row) => (
        <StatusBadge tones={PAGE_STATE_TONES} value={pageState(row)} />
      ),
    },
    {
      // "Last updated" as shoppers read it — moves only on a title/body change.
      accessor: "last_updated_at",
      title: "Shoppers see",
      icon: CalendarBlankIcon,
      render: (row) => (
        <Stack gap={0}>
          <Text size="sm">{formatBs(row.last_updated_at_bs)}</Text>
          <Text c="dimmed" size="xs">
            {formatGregorian(row.last_updated_at)}
          </Text>
        </Stack>
      ),
    },
    rowActionsColumn<PageAdminRow>({
      actions: rowActions,
      linkComponent: Link,
    }),
  ];
}
