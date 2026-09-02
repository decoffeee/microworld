"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";

import { fetchBrief } from "./brief.api";
import { STALE_TIME_MS } from "./brief.constants";
import type { BriefRange, BriefSnapshot } from "./brief.types";

/**
 * Query keys and the one read behind the board.
 *
 * Array-form keys from the framework factory, so `briefKeys.details()`
 * invalidates every range at once — see `usage-doc/admin/primitives.md`. The
 * brief is the "detail" of one window rather than a list of anything, which is
 * why the key is `detail(range)` and not `list({ range })`.
 */
export const briefKeys = createQueryKeys("brief");

/** The board for one window. */
export function useBrief(range: BriefRange) {
  return useQuery<BriefSnapshot>({
    queryKey: briefKeys.detail(range),
    queryFn: () => fetchBrief(range),
    staleTime: STALE_TIME_MS,
  });
}
