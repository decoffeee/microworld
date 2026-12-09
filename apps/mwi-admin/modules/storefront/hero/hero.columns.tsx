import Link from "next/link";

import type { DataTableShellColumn } from "@peppermint/admin";
import { Anchor, Group, Stack, Text } from "@peppermint/ui";
import {
  ArrowsDownUpIcon,
  CalendarBlankIcon,
  PackageIcon,
  PulseIcon,
  QuotesIcon,
  TagIcon,
  YoutubeLogoIcon,
} from "@peppermint/ui/icons";

import { LiveState } from "@/components";
import { formatMoney } from "@/lib/money";

import { HeroOrderCell } from "./components/hero-order-cell";
import { HeroRowActions } from "./components/hero-row-actions";
import { NOT_SHOWN_REASON } from "./hero.constants";
import type { HeroSlideAdmin } from "./hero.types";
import { windowBsLine, windowLine } from "./hero.utils";

/**
 * The hero table, in scan order: where it sits → what it is → whether
 * shoppers see it → what it says and shows → when → the levers.
 *
 * A module-scope constant on purpose: the shell wants stable columns, and
 * everything a cell needs from the list (neighbours, a move in flight) comes
 * from `HeroContext`, not from props.
 *
 * No column is sortable — the order **is** the data, and the ↑/↓ cells are how
 * it changes.
 */
export const HERO_COLUMNS: DataTableShellColumn<HeroSlideAdmin>[] = [
  {
    accessor: "position",
    title: "Order",
    icon: ArrowsDownUpIcon,
    width: 96,
    render: (row) => <HeroOrderCell row={row} />,
  },
  {
    accessor: "product.name",
    title: "Product",
    icon: PackageIcon,
    render: (row) => (
      <Group gap={6} wrap="nowrap">
        <Anchor
          component={Link}
          href={`/catalogue/products/${row.product.id}`}
          size="sm"
        >
          {row.product.name}
        </Anchor>
        {row.product.status === "published" ? null : (
          <Text c="dimmed" size="xs" tt="capitalize">
            {row.product.status}
          </Text>
        )}
      </Group>
    ),
  },
  {
    accessor: "state",
    title: "State",
    icon: PulseIcon,
    width: 130,
    render: (row) => (
      <LiveState
        notShownReason={NOT_SHOWN_REASON}
        record={{
          is_published: row.is_published,
          is_live: row.is_live,
          shows_from: row.shows_from,
          shows_until: row.shows_until,
          visible: row.is_visible,
        }}
      />
    ),
  },
  {
    accessor: "quote",
    title: "Quote",
    icon: QuotesIcon,
    ellipsis: true,
    width: 280,
  },
  {
    accessor: "display_price",
    title: "Shown price",
    icon: TagIcon,
    width: 140,
    render: (row) => <Text size="sm">{formatMoney(row.display_price)}</Text>,
  },
  {
    accessor: "youtube_video_id",
    title: "Video",
    icon: YoutubeLogoIcon,
    width: 130,
    render: (row) =>
      row.youtube_video_id ? (
        <Anchor
          aria-label={`Watch the video for “${row.product.name}” (opens in a new tab)`}
          href={row.youtube_url}
          rel="noopener noreferrer"
          size="sm"
          target="_blank"
        >
          Watch
        </Anchor>
      ) : (
        // A legacy link the server could not read. The word carries the news,
        // red only underlines it.
        <Text c="red" size="sm">
          Can&apos;t read link
        </Text>
      ),
  },
  {
    accessor: "window",
    title: "Window",
    icon: CalendarBlankIcon,
    width: 260,
    render: (row) => {
      const line = windowLine(row);
      if (!line) return <Text size="sm">Always</Text>;
      return (
        <Stack gap={0}>
          <Text size="sm">{line}</Text>
          <Text c="dimmed" size="xs">
            {windowBsLine(row)}
          </Text>
        </Stack>
      );
    },
  },
  {
    // `rowActionsColumn`'s shape (pinned right, never hidden, no title) with a
    // component for the cell — see `HeroRowActions` for why its actions cannot
    // be a static array.
    accessor: "__actions",
    key: "__actions",
    title: "",
    width: 56,
    textAlign: "right",
    defaultVisible: true,
    render: (row) => <HeroRowActions row={row} />,
  },
];
