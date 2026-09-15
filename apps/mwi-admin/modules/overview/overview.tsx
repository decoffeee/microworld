"use client";

import Link from "next/link";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Anchor, Group, Stack, Text, Title } from "@peppermint/ui";

import { BitColumns, SectionHeading, StatTiles } from "@/components";
import { formatGregorianDateTime } from "@/lib/bs";

import { CountTile, ExceptionStrip } from "./components";
import {
  EMPTY_NOTE,
  FRESHNESS_NOTE,
  OVERVIEW_HEADING,
  OVERVIEW_LEAD,
  UNSETTLED_TILE_LABEL,
  UNSETTLED_TILE_NOTE,
  VOLUME_DAYS,
  VOLUME_TRUNCATED_NOTE,
} from "./overview.constants";
import {
  useAuditStrip,
  useLowStockStrip,
  useModerationStrip,
  useOrderVolume,
  useOverviewCounts,
} from "./overview.hooks";

/**
 * `/` — the signed-in landing page.
 *
 * **The question:** what needs a human right now?
 *
 * ## Why it is a signal board and not a report
 *
 * `DESIGN.md` 5C: **exceptions outrank trends.** So the four figures at the top
 * are all things somebody has to act on — orders waiting, money not collected,
 * shelves running out, reviews unjudged — and the three strips underneath are
 * the first few rows of each, with a link to the real screen. There is one
 * chart, and it is last, because thirty days of volume is context for the
 * figures rather than the reason anyone opened this page.
 *
 * This is also the **one expressive surface in the console**
 * (`design-system.md` §1.4). The CRUD tables stay quiet and efficient; the
 * dot-matrix figures and the cell chart live here and nowhere else.
 *
 * ## Every figure is `meta.count`, and there is no analytics endpoint
 *
 * Each tile asks a list endpoint for **one row** and reads the total off the
 * envelope — see `overview.hooks.ts`. Nothing on this page fetches a page of
 * rows to count them, with one declared exception: the chart needs `placed_at`
 * per order, so it reads one capped page and says when that page was not enough.
 *
 * ## Read-only, and honest about when it was read
 *
 * There is nothing to press here but a link and a retry. And because the
 * figures come from separate queries that do not agree to the second,
 * `FRESHNESS_NOTE` says so under the tiles — `DESIGN.md` Part 3, Truth. A
 * dashboard is the one screen where an uncaveated number gets acted on
 * immediately.
 *
 * ### Output contract
 *
 * Loading is per-region: skeletons shaped like the tiles and the strip rows, so
 * one slow count cannot blank the page. Request-failed is per-region too —
 * **four independent queries fail independently**, and a broken low-stock count
 * leaves the other three figures readable. Empty is `EMPTY_NOTE` when all four
 * counts are genuinely zero, rather than a grid of zeros dressed as data.
 * Permission-denied is N/A: any `is_staff` account may read every figure here.
 * Read-only and pending-mutation are N/A — there are no mutations.
 */
export function ModuleOverview() {
  const counts = useOverviewCounts();
  const volume = useOrderVolume();
  const lowStock = useLowStockStrip();
  const moderation = useModerationStrip();
  const audit = useAuditStrip();

  /**
   * "Nothing needs attention" is only true when we actually asked and got zero.
   *
   * A count that is still pending or that failed reads as `0` in
   * `TileCount.value`, and treating that as quiet would turn a broken page into
   * a reassuring one.
   */
  const tiles = [
    counts.ordersNeedingAction,
    counts.ordersUnsettled,
    counts.lowStockVariants,
    counts.reviewsWaiting,
  ];
  const allSettled = tiles.every((tile) => !tile.isPending && !tile.isError);
  const nothingToDo = allSettled && tiles.every((tile) => tile.value === 0);

  return (
    <ModuleErrorBoundary moduleName="Overview">
      <Stack gap="xl" p="lg">
        <Stack gap={4}>
          <Title order={1}>{OVERVIEW_HEADING}</Title>
          <Text c="dimmed" size="sm">
            {OVERVIEW_LEAD}
          </Text>
        </Stack>

        <Stack gap="sm">
          <StatTiles columns={4}>
            <CountTile
              count={counts.ordersNeedingAction}
              href="/orders"
              label="Orders needing action"
              note="Pending, confirmed or being picked"
            />
            <CountTile
              count={counts.ordersUnsettled}
              href="/orders"
              label={UNSETTLED_TILE_LABEL}
              note={UNSETTLED_TILE_NOTE}
            />
            <CountTile
              count={counts.lowStockVariants}
              href="/catalogue/stock"
              label="Variants low on stock"
              note="At or under their threshold"
            />
            <CountTile
              count={counts.reviewsWaiting}
              href="/reviews"
              label="Reviews waiting"
              note="Oldest first in the queue"
            />
          </StatTiles>

          <Text c="dimmed" size="xs">
            {FRESHNESS_NOTE}
          </Text>

          {nothingToDo ? <Text size="sm">{EMPTY_NOTE}</Text> : null}
        </Stack>

        <ExceptionStrip
          emptyNote="Every variant is above its threshold."
          href="/catalogue/stock"
          isError={lowStock.isError}
          isPending={lowStock.isPending}
          linkLabel="The whole queue"
          retry={() => void lowStock.refetch()}
          title="Running out"
        >
          {(lowStock.data?.rows ?? []).map((row) => (
            <Group gap="sm" justify="space-between" key={row.id} wrap="nowrap">
              <Anchor
                component={Link}
                href={`/catalogue/stock/${row.id}`}
                size="xs"
                truncate="end"
              >
                {row.product_name} · {row.name_suffix || row.sku}
              </Anchor>
              <Text ff="var(--font-mono)" fz="xs">
                {row.stock_cached} / {row.low_stock_threshold}
              </Text>
            </Group>
          ))}
        </ExceptionStrip>

        <ExceptionStrip
          emptyNote="Nothing is waiting for a verdict."
          href="/reviews"
          isError={moderation.isError}
          isPending={moderation.isPending}
          linkLabel="The moderation queue"
          retry={() => void moderation.refetch()}
          title="Waiting for a verdict"
        >
          {(moderation.data?.rows ?? []).map((row) => (
            <Group gap="sm" justify="space-between" key={row.id} wrap="nowrap">
              <Text fz="xs" truncate="end">
                {row.product_name} · {row.title || "No title"}
              </Text>
              <Text c="dimmed" ff="var(--font-mono)" fz="xs">
                {row.rating}/5
              </Text>
            </Group>
          ))}
        </ExceptionStrip>

        <ExceptionStrip
          emptyNote="No events recorded yet. On a running shop that is worth looking into."
          href="/audit"
          isError={audit.isError}
          isPending={audit.isPending}
          linkLabel="The whole log"
          retry={() => void audit.refetch()}
          title="Latest activity"
        >
          {(audit.data?.rows ?? []).map((row) => (
            <Group gap="sm" justify="space-between" key={row.id} wrap="nowrap">
              <Text fz="xs" truncate="end">
                {row.action} · {row.entity_type}
              </Text>
              <Text c="dimmed" ff="var(--font-mono)" fz="xs">
                {formatGregorianDateTime(row.created_at)}
              </Text>
            </Group>
          ))}
        </ExceptionStrip>

        <Stack gap="sm">
          <SectionHeading
            aside={
              <Text c="dimmed" size="xs">
                {VOLUME_DAYS} days
              </Text>
            }
            level="h3"
            title="Orders per day"
          />

          {volume.isError ? (
            <Text c="dimmed" size="xs">
              The window could not be read.
            </Text>
          ) : volume.volume ? (
            <Stack gap={6}>
              <BitColumns days={volume.volume.days} />
              {volume.volume.truncated ? (
                <Text c="dimmed" size="xs">
                  {VOLUME_TRUNCATED_NOTE}
                </Text>
              ) : null}
            </Stack>
          ) : (
            <Text c="dimmed" size="xs">
              Counting…
            </Text>
          )}
        </Stack>
      </Stack>
    </ModuleErrorBoundary>
  );
}
