"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@peppermint/ui";

import { useOrgContext } from "@/lib/orgContext";
import {
  isProfilesPermissionDenied,
  profileKeys,
  searchDirectory,
} from "@/lib/profiles";
import {
  activeFilterCount,
  fromSearchParams,
  toDirectoryParams,
  toSearchParams,
  type DirectoryFilters,
} from "./directory.filters";
import type { DirectoryState } from "./Directory.types";

/**
 * Directory search.
 *
 * Filters and page live in the URL rather than component state: a colleague
 * search is exactly the kind of thing people share and come back to, and
 * STANDARDS.md puts a list's search, filters and pagination in route state for
 * that reason.
 */
export function useDirectory(): DirectoryState {
  const router = useRouter();
  const searchParams = useSearchParams();
  const org = useOrgContext();
  const organizationId = org.organizationId;

  const { page, ...filters } = useMemo(
    () => fromSearchParams(new URLSearchParams(searchParams?.toString() ?? "")),
    [searchParams],
  );

  const params = useMemo(
    () =>
      organizationId ? toDirectoryParams(organizationId, filters, page) : null,
    [organizationId, filters, page],
  );

  const query = useQuery({
    queryKey: profileKeys.directoryList(
      params ?? { organization: "", page: 1 },
    ),
    queryFn: () => searchDirectory(params as NonNullable<typeof params>),
    // The backend rejects a directory call without an organization outright,
    // so the request waits rather than firing a guaranteed 400.
    enabled: Boolean(params) && !org.needsSelection,
    retry: false,
  });

  const push = useCallback(
    (next: DirectoryFilters, nextPage: number) => {
      const qs = toSearchParams(next, nextPage).toString();
      router.replace(qs ? `/directory?${qs}` : "/directory", { scroll: false });
    },
    [router],
  );

  const setFilters = useCallback(
    (patch: Partial<DirectoryFilters>) => {
      // Any filter change resets to page 1 — staying on page 4 of a result set
      // that no longer exists shows an empty screen for no reason.
      push({ ...filters, ...patch }, 1);
    },
    [filters, push],
  );

  const clearFilters = useCallback(
    () => push({ q: "", skill: "", language: "", hasPhoto: false }, 1),
    [push],
  );

  const setPage = useCallback(
    (nextPage: number) => push(filters, nextPage),
    [filters, push],
  );

  const hasFilters =
    Boolean(filters.q.trim()) || activeFilterCount(filters) > 0;
  const total = query.data?.total ?? 0;

  return {
    filters,
    page,
    results: query.data ?? null,
    organizationId,
    isLoading: org.isLoading || query.isLoading,
    isFetching: query.isFetching,
    isDenied: query.isError && isProfilesPermissionDenied(query.error),
    isError: query.isError && !isProfilesPermissionDenied(query.error),
    needsOrganization: org.needsSelection,
    isNoResults: Boolean(query.data) && total === 0 && hasFilters,
    isEmpty: Boolean(query.data) && total === 0 && !hasFilters,
    setFilters,
    clearFilters,
    setPage,
    refetch: () => void query.refetch(),
  };
}
