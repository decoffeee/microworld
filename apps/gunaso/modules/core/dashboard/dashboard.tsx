"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ModuleErrorBoundary } from "@peppermint/admin";
import { Box, Stack } from "@peppermint/ui";
import { TimerIcon, TrayIcon, WarningOctagonIcon } from "@peppermint/ui/icons";

import { RANGE_COMPARISONS } from "./dashboard.constants";
import {
  dashboardKeys,
  useDashboardOverview,
  useTodaySnapshot,
} from "./dashboard.hooks";
import type { DashboardRange } from "./dashboard.types";
import {
  BacklogTile,
  CategoryTile,
  DashboardHeader,
  RateTile,
  RegistryTotalsCard,
  StatTile,
  StatusMixTile,
  TodayRail,
  VolumeTile,
  WorkerHealthNotice,
} from "./components";

import classes from "./dashboard.module.css";

// The charts subpath ships its own stylesheet; the base bundle mounted by
// AppWrapper does not include it. Imported here rather than in the root layout
// so only this route carries it.
import "@peppermint/ui/styles/charts.css";

const TILE_ICON_SIZE = 14;

/**
 * The staff portal's landing page — Today and Dashboard, merged.
 *
 * **The one question:** is the office keeping up, and what needs attention right
 * now? Those used to be two routes answering half of it each, which meant the
 * operator held the other half in their head (DESIGN.md §1.3) and paid a
 * navigation for every comparison.
 *
 * **Two regions, one anchor.** The bento board on the left is the operation over
 * a window; the rail on the right is this shift, then the six queues that
 * outlive it, then the totals that never need acting on at all. The page anchor
 * is the intake-vs-resolution chart, which holds that position on size and
 * placement rather than on a treatment of its own — every tile is the same plain
 * bordered card, and every action lives in the header, so nothing below it
 * competes for the eye.
 *
 * **Two reads, not one.** Overall stats are re-fetched when the range changes;
 * today's are not. A single combined query would refetch the rail on every
 * toggle of a control that has nothing to do with it, flashing skeletons over
 * figures that did not move.
 *
 * Output contract: loading, request-failed (per tile, with retry), and empty are
 * owned by `BentoTile`. Permission-denied is **N/A** — gunaso has no auth yet, so
 * there is no role to deny; it becomes a real state the day `lib/api.ts` gains
 * its auth callbacks. Read-only / archived / conflicting-edits are **N/A**: the
 * page mutates nothing.
 */
export function ModuleDashboard() {
  const [range, setRange] = useState<DashboardRange>("12m");
  const queryClient = useQueryClient();

  const overview = useDashboardOverview(range);
  const today = useTodaySnapshot();

  const data = overview.data;
  const comparison = RANGE_COMPARISONS[range];

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
  };

  return (
    <ModuleErrorBoundary moduleName="dashboard" resetKeys={[range]}>
      {/* AdminShell.Main carries no padding — a shell-wide inset is wrong for
          full-bleed surfaces, so each page owns its own gutter. */}
      <Stack gap="lg" p="md">
        <DashboardHeader
          generatedAt={data?.generatedAt}
          onRangeChange={setRange}
          onRefresh={handleRefresh}
          queues={today.data?.queues}
          queuesLoading={today.isPending}
          range={range}
          refreshing={overview.isFetching || today.isFetching}
        />

        {/* Shown only when it applies, and quiet when it is: worker health is
            inferred from a rising oldest-queued age, not reported by any
            endpoint, and an inference dressed as an alarm gets ignored. */}
        <WorkerHealthNotice worker={today.data?.worker} />

        <Box className={classes.split}>
          <Box className={classes.bento}>
            <VolumeTile
              className={classes.volume}
              error={overview.error}
              loading={overview.isPending}
              onRetry={() => void overview.refetch()}
              range={range}
              trend={data?.trend ?? []}
            />

            <StatTile
              className={classes.open}
              comparisonLabel={comparison}
              error={overview.error}
              icon={<TrayIcon aria-label="Open" size={TILE_ICON_SIZE} />}
              intent="lower-is-better"
              loading={overview.isPending}
              metric={data?.open ?? EMPTY_METRIC}
              onRetry={() => void overview.refetch()}
              title="Open now"
            />

            <StatTile
              className={classes.sla}
              comparisonLabel={comparison}
              error={overview.error}
              icon={
                <WarningOctagonIcon
                  aria-label="Breaching SLA"
                  size={TILE_ICON_SIZE}
                />
              }
              intent="lower-is-better"
              loading={overview.isPending}
              metric={data?.breachingSla ?? EMPTY_METRIC}
              onRetry={() => void overview.refetch()}
              title="Breaching SLA"
              valueTone="critical"
            />

            <StatusMixTile
              className={classes.statusMix}
              error={overview.error}
              loading={overview.isPending}
              onRetry={() => void overview.refetch()}
              statusMix={data?.statusMix ?? []}
              total={data?.totalGrievances ?? 0}
            />

            <RateTile
              className={classes.resolutionRate}
              error={overview.error}
              loading={overview.isPending}
              onRetry={() => void overview.refetch()}
              ratePct={data?.resolutionRatePct ?? 0}
            />

            <StatTile
              className={classes.speed}
              comparisonLabel={comparison}
              error={overview.error}
              icon={
                <TimerIcon aria-label="Time to resolve" size={TILE_ICON_SIZE} />
              }
              intent="lower-is-better"
              loading={overview.isPending}
              metric={data?.avgDaysToResolve ?? EMPTY_METRIC}
              onRetry={() => void overview.refetch()}
              title="Avg. days to resolve"
              unit="days"
            />

            <CategoryTile
              categories={data?.topCategories ?? []}
              className={classes.categories}
              error={overview.error}
              loading={overview.isPending}
              onRetry={() => void overview.refetch()}
            />

            <BacklogTile
              buckets={data?.backlogAge ?? []}
              className={classes.backlog}
              error={overview.error}
              loading={overview.isPending}
              onRetry={() => void overview.refetch()}
            />
          </Box>

          <Box className={classes.rail}>
            <TodayRail
              error={today.error}
              loading={today.isPending}
              onRetry={() => void today.refetch()}
              snapshot={today.data}
            />

            {/* Last in the rail on purpose. These figures never need acting on,
                so they sit below the two cards that sometimes do. */}
            <RegistryTotalsCard
              error={today.error}
              loading={today.isPending}
              onRetry={() => void today.refetch()}
              totals={today.data?.totals}
            />
          </Box>
        </Box>
      </Stack>
    </ModuleErrorBoundary>
  );
}

/**
 * What a `StatTile` renders while the figure is loading or after it failed.
 *
 * `deltaPct: null` rather than `0` on purpose — zero is a claim that nothing
 * moved, and the tile is not entitled to make it when it has no data.
 */
const EMPTY_METRIC = { value: 0, deltaPct: null, spark: [] };

export default ModuleDashboard;
