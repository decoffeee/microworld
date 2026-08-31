"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";
import { useReducedMotion } from "@peppermint/ui";

import { fetchDashboardOverview, fetchTodaySnapshot } from "./dashboard.api";
import { CHART_ENTRY } from "./dashboard.constants";
import type {
  DashboardOverview,
  DashboardRange,
  TodaySnapshot,
} from "./dashboard.types";

/**
 * Query keys and the two reads behind the page.
 *
 * Array-form keys from the framework factory, so `dashboardKeys.lists()`
 * invalidates every range variant at once — see `usage-doc/admin/primitives.md`.
 * The overview is a "list" (one per range); today is the "detail" of a single
 * fixed thing, which is why it uses `detail("today")` rather than a third shape.
 */
export const dashboardKeys = createQueryKeys("dashboard");

/**
 * How long a figure may be shown before it is refetched.
 *
 * An operations board is read for minutes at a time, so a cold refetch on every
 * range toggle would flash skeletons over numbers that have not moved. A minute
 * of staleness is well inside what the freshness stamp already discloses.
 */
const STALE_TIME_MS = 60_000;

/** Overall stats for one window. Drives the bento grid. */
export function useDashboardOverview(range: DashboardRange) {
  return useQuery<DashboardOverview>({
    queryKey: dashboardKeys.list({ range }),
    queryFn: () => fetchDashboardOverview(range),
    staleTime: STALE_TIME_MS,
  });
}

/** Today's counters and queue depths. Drives the Today rail. */
export function useTodaySnapshot() {
  return useQuery<TodaySnapshot>({
    queryKey: dashboardKeys.detail("today"),
    queryFn: fetchTodaySnapshot,
    staleTime: STALE_TIME_MS,
  });
}

/**
 * The recharts animation props every chart on the page enters with.
 *
 * One hook rather than four literals so the board draws as one gesture, and so
 * `prefers-reduced-motion` is honoured in one place. Under reduced motion the
 * chart is simply already drawn — the same contract the CSS wave keeps, and the
 * reason this is a hook at all: recharts reads none of the media queries the
 * stylesheet does, so an untreated chart is the one thing on the page that
 * would still move for an operator who asked it not to (DESIGN.md Layer 6).
 */
export function useChartEntry() {
  const reduced = useReducedMotion();

  if (reduced) return { isAnimationActive: false } as const;

  return {
    isAnimationActive: true,
    animationBegin: CHART_ENTRY.begin,
    animationDuration: CHART_ENTRY.duration,
    animationEasing: CHART_ENTRY.easing,
  } as const;
}

/**
 * False on the first paint, true from the next one — the switch a chart that
 * animates through a CSS transition needs.
 *
 * `RingProgress` is not a chart library component; its arc is an SVG
 * `stroke-dasharray`, which transitions but does not animate from nothing on
 * its own. Mounting the ring empty and filling it one frame later is what turns
 * that transition into an entry. Under reduced motion it starts already true,
 * so the ring is simply drawn.
 */
export function useChartDrawn() {
  const reduced = useReducedMotion();
  const [drawn, setDrawn] = useState(false);

  // Flipped from a frame callback rather than from the effect body: the empty
  // ring has to reach the screen before the filled one is asked for, or the
  // browser coalesces the two values and there is nothing to transition
  // between. A synchronous flip here would also be a cascading render.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return reduced || drawn;
}
