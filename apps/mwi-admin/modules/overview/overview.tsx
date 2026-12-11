"use client";

import Link from "next/link";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Anchor, Group, SimpleGrid, Stack, Text, Title } from "@peppermint/ui";

import { Mono, StatTiles } from "@/components";

import { CellBar, CountTile, ExceptionStrip, MixPanel } from "./components";
import {
  EMPTY_NOTE,
  FRESHNESS_NOTE,
  OVERVIEW_HEADING,
  OVERVIEW_LEAD,
  STOCK_CELLS,
} from "./overview.constants";
import {
  useAttention,
  useLowStockStrip,
  useOverviewCounts,
} from "./overview.hooks";

import classes from "./overview.module.css";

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
 * ## The charts are compositions, never trends
 *
 * The two `MixPanel`s under the tiles draw what the catalogue and the
 * campaigns are made of *now* — a few more counts, as squares — and each
 * "Running out" row carries its stock against its threshold. Nothing is a line
 * over time: there is no series to draw one from.
 *
 * ### Output contract
 *
 * Loading and request-failed are per-region, so one slow or broken count
 * leaves the others readable. Empty is "Needs attention"'s own sentence
 * (`EMPTY_NOTE`). Permission-denied is N/A: any staff account may read every
 * figure here. There are no mutations.
 */
export function ModuleOverview() {
  const counts = useOverviewCounts();
  const lowStock = useLowStockStrip();
  const attention = useAttention();

  const scheduled = counts.scheduledCampaigns;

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
            <CountTile
              count={counts.liveCampaigns}
              href="/campaigns"
              label="Live deals"
              note={
                scheduled.isPending || scheduled.isError
                  ? "Campaigns showing now"
                  : `${scheduled.value} more scheduled`
              }
            />
            <CountTile
              count={counts.storefrontLive}
              href="/storefront/collections"
              label="Live on the home page"
              note={`${counts.liveCollections} collections · ${counts.liveSlides} hero slides`}
            />
          </StatTiles>

          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
            <MixPanel
              emptyNote="No products yet."
              href="/catalogue/products"
              linkLabel="All products"
              parts={[
                {
                  key: "published",
                  label: "Published",
                  count: counts.publishedProducts,
                  tone: "ink",
                },
                {
                  key: "draft",
                  label: "Draft",
                  count: counts.draftProducts,
                  tone: "mid",
                },
                {
                  key: "archived",
                  label: "Archived",
                  count: counts.archivedProducts,
                  tone: "faint",
                },
              ]}
              title="Catalogue"
              unit="products"
            />
            <MixPanel
              emptyNote="No campaigns yet."
              href="/campaigns"
              layout="rows"
              linkLabel="All campaigns"
              parts={[
                {
                  key: "live",
                  label: "Live",
                  count: counts.liveCampaigns,
                  tone: "ink",
                },
                {
                  key: "scheduled",
                  label: "Scheduled",
                  count: counts.scheduledCampaigns,
                  tone: "ink",
                },
                {
                  key: "draft",
                  label: "Draft or paused",
                  count: counts.draftCampaigns,
                  tone: "ink",
                },
                {
                  key: "ended",
                  label: "Ended",
                  count: counts.endedCampaigns,
                  tone: "ink",
                },
              ]}
              title="Campaigns"
              unit="campaigns"
            />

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
                <Group
                  gap="sm"
                  justify="space-between"
                  key={row.id}
                  wrap="nowrap"
                >
                  <Anchor
                    component={Link}
                    href={`/catalogue/stock/${row.id}`}
                    size="xs"
                    truncate="end"
                  >
                    {row.product_name} · {row.name_suffix || row.sku}
                  </Anchor>
                  <Group gap="sm" wrap="nowrap">
                    <CellBar
                      cells={STOCK_CELLS}
                      parts={[
                        { value: row.stock_cached, tone: "ink" },
                        {
                          value: row.low_stock_threshold - row.stock_cached,
                          tone: "faint",
                        },
                      ]}
                    />
                    <Mono className={classes.stock}>
                      {row.stock_cached} / {row.low_stock_threshold}
                    </Mono>
                  </Group>
                </Group>
              ))}
            </ExceptionStrip>

            <ExceptionStrip
              emptyNote={EMPTY_NOTE}
              href="/campaigns"
              isError={attention.isError}
              isPending={attention.isPending}
              linkLabel="All campaigns"
              retry={attention.refetch}
              title="Needs attention"
            >
              {attention.items.map((item) => (
                <Group
                  gap="sm"
                  justify="space-between"
                  key={item.key}
                  wrap="nowrap"
                >
                  <Anchor
                    component={Link}
                    href={item.href}
                    size="xs"
                    truncate="end"
                  >
                    {item.label}
                  </Anchor>
                  <Text c="dimmed" fz="xs" ta="right">
                    {item.reason}
                  </Text>
                </Group>
              ))}
            </ExceptionStrip>
          </SimpleGrid>

          <Text c="dimmed" size="xs">
            {FRESHNESS_NOTE}
          </Text>
        </Stack>
      </Stack>
    </ModuleErrorBoundary>
  );
}
