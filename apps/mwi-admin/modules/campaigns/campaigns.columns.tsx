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
  PackageIcon,
  PulseIcon,
  TagIcon,
  TrashIcon,
} from "@peppermint/ui/icons";

import { Mono } from "@/components";
import { formatBs, formatGregorianDateTime } from "@/lib/bs";

import { CAMPAIGN_STATE_TONES } from "./campaigns.constants";
import type { CampaignAdmin } from "./campaigns.types";
import { campaignDisplayState, formatEndsIn } from "./campaigns.utils";

/**
 * The list columns: who it is, where it stands, when it runs, how many deals.
 *
 * ## No sort, no column filters
 *
 * `promotions.md`: **no `ordering` param exists**, and the one filter the
 * server has — `?state=` — is the tab strip. A sort arrow that does nothing is
 * a lever with no linkage, so no column is `sortable`.
 *
 * ## State is derived, so it is a `render`, not `statusColumn`
 *
 * `statusColumn` reads one raw accessor. The word on screen also depends on
 * `first_published_at` (Draft vs Paused), so the cell computes it through
 * `campaignDisplayState` and renders the shared `StatusBadge`.
 *
 * ## Delete is hidden once published
 *
 * Never-published only (`first_published_at === null`); the menu item is
 * removed, not greyed.
 */
export function buildCampaignColumns(options: {
  onDelete: (row: CampaignAdmin) => void;
}): DataTableShellColumn<CampaignAdmin>[] {
  const actions: RowAction<CampaignAdmin>[] = [
    {
      key: "open",
      label: "Open",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `/campaigns/${row.id}`,
    },
    {
      key: "delete",
      label: "Delete…",
      icon: <TrashIcon size={14} />,
      destructive: true,
      hidden: (row) => row.first_published_at !== null,
      onClick: (row) => options.onDelete(row),
    },
  ];

  return [
    {
      accessor: "name",
      title: "Campaign",
      icon: TagIcon,
      sortable: false,
      render: (row) => (
        <Stack gap={0}>
          <Anchor
            component={Link}
            fw={500}
            href={`/campaigns/${row.id}`}
            size="sm"
          >
            {row.name}
          </Anchor>
          <Mono>{row.code}</Mono>
        </Stack>
      ),
    },
    {
      accessor: "state",
      title: "State",
      icon: PulseIcon,
      render: (row) => (
        <StatusBadge
          tones={CAMPAIGN_STATE_TONES}
          value={campaignDisplayState(row)}
        />
      ),
    },
    {
      accessor: "starts_at",
      key: "runs",
      title: "Runs",
      icon: CalendarBlankIcon,
      render: (row) => (
        <Stack gap={0}>
          <Text size="sm">
            {formatGregorianDateTime(row.starts_at)} –{" "}
            {formatGregorianDateTime(row.ends_at)}
          </Text>
          <Text c="dimmed" size="xs">
            {row.state === "live" ? `${formatEndsIn(row.ends_at)} · ` : ""}
            {formatBs(row.starts_at_bs)} – {formatBs(row.ends_at_bs)}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "item_count",
      title: "Deals",
      icon: PackageIcon,
      textAlign: "right",
      width: 90,
    },
    rowActionsColumn<CampaignAdmin>({ actions, linkComponent: Link }),
  ];
}
