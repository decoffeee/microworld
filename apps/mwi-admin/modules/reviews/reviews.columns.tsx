"use client";

import type { DataTableShellColumn, RowAction } from "@peppermint/admin";
import {
  booleanColumn,
  dateColumn,
  rowActionsColumn,
  statusColumn,
} from "@peppermint/admin";
import { Rating, Stack, Text } from "@peppermint/ui";
import {
  CalendarBlankIcon,
  NotePencilIcon,
  PackageIcon,
  PulseIcon,
  StarIcon,
  UsersIcon,
} from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";

import { REVIEW_STATUS_TONES, reviewExcerpt } from "./reviews.constants";
import type { ReviewModeration, ReviewStatus } from "./reviews.types";

/**
 * The one column set `decisions.md` §"`/reviews`" fixes: identity → the
 * decision's own evidence → who wrote it → status → the fact that changes
 * what the verdict means → when. Every column carries an icon (framework
 * rule); `statusColumn`/`dateColumn`/`booleanColumn` do not accept one, so
 * each is spread and the icon added after.
 *
 * `onModerate` is threaded in rather than baked into a module-scope
 * constant — same reasoning as `catalogue/stock/stock.columns.tsx`'s
 * `buildLowStockColumns`: the row action opens a modal owned by the page,
 * not by this file.
 *
 * A review's `body` is user-submitted text of unbounded length. The Review
 * column caps its width and truncates both lines — `reviewExcerpt`'s own
 * character cap plus a CSS `truncate` is belt-and-suspenders: the excerpt
 * keeps the average row short, and the truncate keeps a title alone longer
 * than the excerpt from blowing the row out.
 */
export function buildReviewColumns(
  onModerate: (row: ReviewModeration) => void,
): DataTableShellColumn<ReviewModeration>[] {
  const actions: RowAction<ReviewModeration>[] = [
    {
      key: "moderate",
      label: "Moderate…",
      icon: <PulseIcon size={14} />,
      onClick: (row) => onModerate(row),
      // `customers` "Review moderation": a review must be `pending` to be
      // moderated — `published`/`rejected` are read-only history, so the
      // action disappears there rather than failing when pressed
      // (`.claude/CLAUDE.md`: hidden, never disabled).
      hidden: (row) => row.status !== "pending",
    },
  ];

  return [
    {
      accessor: "product_name",
      title: "Product",
      icon: PackageIcon,
    },
    {
      accessor: "rating",
      title: "Rating",
      icon: StarIcon,
      render: (row) => (
        <Stack align="flex-start" gap={2}>
          <Rating readOnly size="xs" value={row.rating} />
          <Text c="dimmed" size="xs">
            {row.rating} / 5
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "title",
      title: "Review",
      render: (row) => (
        <Stack gap={0} maw={280}>
          <Text fw={500} size="sm" truncate="end">
            {row.title || "—"}
          </Text>
          <Text c="dimmed" size="xs" truncate="end">
            {reviewExcerpt(row.body)}
          </Text>
        </Stack>
      ),
    },
    {
      accessor: "customer_name",
      title: "Customer",
      icon: UsersIcon,
      render: (row) => (
        <Stack gap={0}>
          <Text size="sm">{row.customer_name}</Text>
          <Text c="dimmed" size="xs">
            {row.customer_email}
          </Text>
        </Stack>
      ),
    },
    {
      ...statusColumn<ReviewModeration, ReviewStatus>({
        accessor: "status",
        title: "Status",
        tones: REVIEW_STATUS_TONES,
      }),
      icon: PulseIcon,
    },
    {
      ...booleanColumn<ReviewModeration>({
        accessor: "is_edited",
        title: "Edited",
        trueLabel: "Edited",
        falseLabel: "—",
      }),
      icon: NotePencilIcon,
    },
    {
      ...dateColumn<ReviewModeration>({
        accessor: "created_at",
        title: "Waiting since",
        // `created_at` has no BS twin (`customers` "Models") — unlike
        // `orders`/`audit`, this row carries a plain ISO timestamp with
        // nothing beside it, so `dateColumn`'s "rendered as given" default
        // would show it unformatted. `format` is the escape hatch for that.
        format: (value) =>
          formatGregorianDateTime(
            typeof value === "string" ? value : undefined,
          ),
      }),
      icon: CalendarBlankIcon,
    },
    rowActionsColumn<ReviewModeration>({ actions }),
  ];
}
