"use client";

import { Stack } from "@peppermint/ui";

import { TodayStats } from "../today-stats";
import { WaitingCard } from "../waiting-card";

import type { TodayRailProps } from "./TodayRail.types";

/**
 * The right-hand region: how the shift is going, then what is still queued.
 *
 * No heading of its own — each card titles itself, because the two answer
 * different questions over different time scales. "Today" resets at midnight;
 * "Waiting on you" does not, and a shared heading would have made one of them a
 * lie (Truth outranks tidiness — DESIGN.md Part 3).
 *
 * The actions that used to open this region now live in the header's
 * quick-actions menu, so the whole rail is read-only. That leaves the page with
 * a single anchor — the intake-vs-resolution chart — and no regional anchor here
 * competing with it (§1.1).
 */
export function TodayRail({
  snapshot,
  loading = false,
  error = null,
  onRetry,
}: TodayRailProps) {
  return (
    <Stack gap="md">
      <TodayStats
        error={error}
        loading={loading}
        onRetry={onRetry}
        snapshot={snapshot}
      />

      <WaitingCard
        error={error}
        loading={loading}
        onRetry={onRetry}
        queues={snapshot?.queues}
      />
    </Stack>
  );
}
