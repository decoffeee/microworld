"use client";

import { AppendOnlyTrail, type TrailEntry } from "@/components";

import type { AttemptsTableProps } from "./attempts-table.types";

const OUTCOME_LABEL: Record<
  AttemptsTableProps["attempts"][number]["outcome"],
  string
> = {
  success: "Accepted",
  temporary_failure: "Temporary failure",
  permanent_failure: "Permanent failure",
};

/**
 * "Dispatch attempts" — via `AppendOnlyTrail`, so the three rules it enforces
 * (no edit/delete affordance, native order, no total) apply here for free. **A
 * retry never rewrites an earlier attempt** — every attempt this event ever
 * makes adds a row, and the row that failed stays exactly as it was.
 *
 * `isSmsChannel` exists only to word the empty state honestly: an SMS request
 * that has never been attempted is not "waiting for a worker" the way an email
 * one is — there is no gateway in this release, so it will fail the moment the
 * worker does pick it up.
 */
export function AttemptsTable({ attempts, isSmsChannel }: AttemptsTableProps) {
  const entries: TrailEntry[] = attempts.map((attempt) => ({
    id: attempt.id,
    timestamp: attempt.timestamp,
    summary: `Attempt ${attempt.attemptNumber} — ${OUTCOME_LABEL[attempt.outcome]}`,
    detail: attempt.detail,
  }));

  return (
    <AppendOnlyTrail
      emptyLabel={
        isSmsChannel
          ? "No attempt yet — SMS has no gateway in this release, so the first attempt will fail."
          : "No attempt yet — the worker has not picked this up."
      }
      entries={entries}
    />
  );
}
