"use client";

import Link from "next/link";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Anchor, Group, Stack, Text, Title } from "@peppermint/ui";

import { StatTiles } from "@/components";
import { formatGregorianDateTime } from "@/lib/bs";

import { CountTile, ExceptionStrip } from "./components";
import {
  EMPTY_NOTE,
  FRESHNESS_NOTE,
  OVERVIEW_HEADING,
  OVERVIEW_LEAD,
} from "./overview.constants";
import {
  useAuditStrip,
  useLowStockStrip,
  useOverviewCounts,
} from "./overview.hooks";

/**
 * `/` — the signed-in landing page.
 *
 * **The question:** what in the catalogue and the storefront needs me today?
 *
 * ## Why it is a signal board and not a report
 *
 * `DESIGN.md` 5C: **exceptions outrank trends.** The figures at the top are
 * things somebody has to act on — products not yet published, shelves running
 * out — and the strips underneath are the first few rows of each, with a link
 * to the real screen.
 *
 * ## Every figure is `meta.count`, and there is no analytics endpoint
 *
 * Each tile asks a list endpoint for **one row** and reads the total off the
 * envelope — see `overview.hooks.ts`.
 *
 * ### Output contract
 *
 * Loading and request-failed are per-region, so one slow or broken count
 * leaves the others readable. Empty is `EMPTY_NOTE` when every count is
 * genuinely zero. Permission-denied is N/A: any staff account may read every
 * figure here. There are no mutations.
 */
export function ModuleOverview() {
  const counts = useOverviewCounts();
  const lowStock = useLowStockStrip();
  const audit = useAuditStrip();

  /**
   * "Nothing needs attention" is only true when we actually asked and got zero.
   * A count still pending or failed reads as `0` in `TileCount.value`.
   */
  const tiles = [counts.draftProducts, counts.lowStockVariants];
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
              count={counts.draftProducts}
              href="/catalogue/products"
              label="Products in draft"
              note="Not on the storefront yet"
            />
            <CountTile
              count={counts.lowStockVariants}
              href="/catalogue/stock"
              label="Variants low on stock"
              note="At or under their threshold"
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
      </Stack>
    </ModuleErrorBoundary>
  );
}
