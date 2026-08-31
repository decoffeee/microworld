"use client";

import { useEffect, useMemo } from "react";
import { notifications, useInfiniteQuery } from "@peppermint/ui";

import {
  listWorkItems,
  resolveTitle,
  WORK_STATUS_LABEL,
  workKeys,
  type WorkItem,
  type WorkListParams,
  type WorkStatus,
} from "@/lib/work";
import { PRIORITY_RANK } from "./cases.styles";

export type StatusFilter = "all" | WorkStatus;
export type SortKey = "recent" | "priority" | "due" | "title";

/**
 * Curated status tabs. `all` is unfiltered; the rest map to a real `WorkStatus`
 * and drive the server-side `?status` filter (the remaining statuses stay
 * reachable through search / the "all" tab).
 */
export const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in_progress", label: WORK_STATUS_LABEL.in_progress },
  { value: "review_pending", label: WORK_STATUS_LABEL.review_pending },
  { value: "blocked", label: WORK_STATUS_LABEL.blocked },
  { value: "closure_pending", label: WORK_STATUS_LABEL.closure_pending },
  { value: "closed", label: WORK_STATUS_LABEL.closed },
];

const SORT_LABELS: Record<SortKey, string> = {
  recent: "Recent",
  priority: "Priority",
  due: "Due date",
  title: "Title",
};

export const SORT_KEYS = Object.keys(SORT_LABELS) as SortKey[];

export function sortLabel(key: SortKey): string {
  return SORT_LABELS[key];
}

/** Shared "no backend yet" feedback for inert actions (mutations land in P3). */
export function notConnected(): void {
  notifications.show({ message: "Not connected yet", color: "gray" });
}

/**
 * `/work/items/` is page-number paginated (DRF `StandardPagination`: default
 * 20, `max_page_size` 100, `meta = { count, page, page_size, next, previous }`).
 * 24 divides evenly into the block grid's 1/2/3/4 columns, so a full page never
 * leaves a ragged final row.
 */
const PAGE_SIZE = 24;

/**
 * Visible work items for the selected status tab, one page at a time. `?status`
 * is applied server-side and is part of the query key, so each tab caches its
 * own page stack.
 *
 * Search + sort still run client-side over the pages loaded so far — the
 * backend list endpoint exposes no `search` or `ordering` parameter (only
 * `status`, `priority`, `responsible_unit`, `fiscal_year`, `overdue`, fixed
 * `-updated_at` ordering), so there is nothing to delegate to yet.
 */
export function useWorkItems(status: StatusFilter) {
  const filters: WorkListParams = { page_size: PAGE_SIZE };
  if (status !== "all") filters.status = status;

  const query = useInfiniteQuery({
    queryKey: workKeys.itemList(filters),
    queryFn: ({ pageParam }) =>
      listWorkItems({ ...filters, page: pageParam as number }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((n, p) => n + p.items.length, 0);
      // A short page also means the end, even if `total` shifted mid-scroll.
      if (lastPage.items.length === 0 || loaded >= lastPage.total)
        return undefined;
      return allPages.length + 1;
    },
  });

  const items = useMemo(
    () => query.data?.pages.flatMap((p) => p.items) ?? [],
    [query.data],
  );

  return {
    ...query,
    items,
    /** Server-side count for the whole filtered set, not just what's loaded. */
    total: query.data?.pages[0]?.total ?? 0,
  };
}

/**
 * Fetches the next page as `sentinelRef` scrolls into view. `root` is the
 * scrolling element (the `ScrollArea` viewport) — passing `null` would observe
 * against the document viewport, which never intersects inside a scroll box.
 */
export function useInfiniteScroll({
  rootRef,
  sentinelRef,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: {
  rootRef: React.RefObject<HTMLDivElement | null>;
  sentinelRef: React.RefObject<HTMLDivElement | null>;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}): void {
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) fetchNextPage();
      },
      // Start the fetch a screenful early so the grid rarely shows a gap.
      { root: rootRef.current, rootMargin: "400px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
    // `fetchNextPage` is referentially stable (React Query), so this only
    // re-subscribes when the sentinel becomes eligible again.
  }, [rootRef, sentinelRef, hasNextPage, isFetchingNextPage, fetchNextPage]);
}

function matchesItem(item: WorkItem, query: string): boolean {
  if (!query) return true;
  return (
    resolveTitle(item).toLowerCase().includes(query) ||
    item.title_np.toLowerCase().includes(query) ||
    item.reference_number.toLowerCase().includes(query) ||
    item.objective.toLowerCase().includes(query)
  );
}

/** Missing deadlines sort last regardless of direction. */
function byDue(a: WorkItem, b: WorkItem): number {
  if (!a.due_at && !b.due_at) return 0;
  if (!a.due_at) return 1;
  if (!b.due_at) return -1;
  return a.due_at.localeCompare(b.due_at);
}

export function useFilteredCases(
  items: WorkItem[] | undefined,
  search: string,
  sort: SortKey,
): WorkItem[] {
  return useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = (items ?? []).filter((w) => matchesItem(w, q));

    const sorted = [...rows];
    if (sort === "priority")
      sorted.sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
      );
    else if (sort === "due") sorted.sort(byDue);
    else if (sort === "title")
      sorted.sort((a, b) => resolveTitle(a).localeCompare(resolveTitle(b)));
    // `recent` keeps the server order (-updated_at).
    return sorted;
  }, [items, search, sort]);
}
