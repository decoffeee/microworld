"use client";

import { useEffect } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";

import type { LiveStateInput } from "./LiveState.types";

/** Past the edge, so the server's clock has crossed it too. */
const EDGE_MARGIN_MS = 2_000;
/** `setTimeout` overflows past ~24.8 days; a day is plenty to re-check. */
const MAX_WAIT_MS = 24 * 60 * 60 * 1_000;

/** The next `shows_from` / `shows_until` still ahead, across published records. */
export function nextWindowEdge(
  records: readonly LiveStateInput[],
  now: number = Date.now(),
): number | null {
  let next: number | null = null;
  for (const record of records) {
    if (!record.is_published) continue;
    for (const edge of [record.shows_from, record.shows_until]) {
      const at = edge ? Date.parse(edge) : Number.NaN;
      if (at > now && (next === null || at < next)) next = at;
    }
  }
  return next;
}

/**
 * Refetches `queryKey` when a window on screen opens or closes.
 *
 * `is_live` is the server's and is only as fresh as the last read: a slide
 * whose window opened after the list loaded still says "not live". Nothing the
 * operator does moves it, so the read is repeated at the edge, a little after
 * it — the state stays the server's word, only the timing is the browser's.
 */
export function useRefetchAtWindowEdges(
  records: readonly LiveStateInput[],
  queryKey: QueryKey,
): void {
  const queryClient = useQueryClient();
  const edge = nextWindowEdge(records);

  useEffect(() => {
    if (edge === null) return;
    const wait = Math.min(edge - Date.now() + EDGE_MARGIN_MS, MAX_WAIT_MS);
    const timer = window.setTimeout(
      () => {
        void queryClient.invalidateQueries({ queryKey });
      },
      Math.max(wait, 0),
    );
    return () => window.clearTimeout(timer);
    // `queryKey` is usually a fresh array each render; re-arming the timer
    // is cheap, and the wait is computed from the clock, not the render.
  }, [edge, queryKey, queryClient]);
}
