"use client";

import { useCallback, useRef } from "react";

import type { UsePollingIntervalOptions } from "./polling-notice.types";

/**
 * A backing-off poll interval for React Query's `refetchInterval`.
 *
 * Three screens poll: the handoff detail, the notification detail, and the
 * dashboard's inferred worker health. All three watch a background worker that
 * may run in seconds or may not be running at all — and neither case is knowable
 * from any endpoint.
 *
 * So the interval doubles, 5s → 10s → 20s → 40s → 60s, and **stops entirely at a
 * terminal state**. A fixed 5-second poll on a queue that has been stuck for
 * forty minutes is 480 requests that all say the same thing, and it makes a
 * calm wait look like an emergency.
 *
 * Returns a function, because `refetchInterval` is called after every fetch and
 * that is exactly where the next delay should be computed.
 *
 * ```ts
 * useQuery({
 *   queryKey: keys.detail(id),
 *   queryFn: () => fetchHandoff(id),
 *   refetchInterval: usePollingInterval({ isTerminal: isSettled(status) }),
 * });
 * ```
 */
export function usePollingInterval({
  isTerminal,
  initialMs = 5_000,
  maxMs = 60_000,
}: UsePollingIntervalOptions): false | (() => number | false) {
  const current = useRef(initialMs);

  const next = useCallback((): number | false => {
    if (isTerminal) return false;
    const value = current.current;
    current.current = Math.min(maxMs, value * 2);
    return value;
  }, [isTerminal, maxMs]);

  // Returning `false` rather than the function so React Query stops scheduling
  // altogether — a function that returns `false` still runs once per settle.
  return isTerminal ? false : next;
}
