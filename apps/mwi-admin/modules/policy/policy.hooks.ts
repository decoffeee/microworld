"use client";

import { useQuery } from "@tanstack/react-query";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";

import * as api from "./policy.api";
import {
  policyAppKeys,
  policyDependencyKeys,
  policyEndpointKeys,
  policyTreeKeys,
  policyVersionKeys,
} from "./policy.keys";

/**
 * The registry's data layer.
 *
 * Every read here is a `useQuery` — there is no mutation in this module, and
 * `policy.api.ts`'s docblock explains why none will ever be added. The
 * changelog (the one other paginated sub-resource) is read through
 * `DataTableShell`'s own `queryGetFn` in `change-log-tab.tsx`, the same
 * pattern `customers.tsx`'s activity table uses — a dedicated hook would just
 * wrap a call the shell already owns.
 */

/** The applications rail. Paginated — `policy_engine` §"Deviations". */
export function useApplications(page: number) {
  return useQuery({
    queryKey: policyAppKeys.list({ page }),
    queryFn: () => api.listApplications(page, DEFAULT_PAGE_SIZE),
  });
}

/** One app's models + endpoints, for the detail drawer. */
export function useApplication(appKey: string | null) {
  return useQuery({
    queryKey: policyAppKeys.detail(appKey ?? ""),
    queryFn: () => api.getApplication(appKey as string),
    enabled: Boolean(appKey),
  });
}

/**
 * The tree, filtered by app and by `include_inactive`. Both are **in the
 * key**, so toggling either is a cache hit on the way back.
 */
export function usePermissionTree(
  appKey: string | null,
  includeInactive: boolean,
) {
  return useQuery({
    queryKey: policyTreeKeys.list({ app: appKey, includeInactive }),
    queryFn: () => api.getPermissionTree(appKey, includeInactive),
  });
}

/** One endpoint's own record — the detail page's header. */
export function useEndpoint(permissionKey: string) {
  return useQuery({
    queryKey: policyEndpointKeys.detail(permissionKey),
    queryFn: () => api.getEndpoint(permissionKey),
    enabled: Boolean(permissionKey),
  });
}

/** `{ forward, backward }` — the Dependencies tab. */
export function useEndpointDependencies(permissionKey: string) {
  return useQuery({
    queryKey: policyDependencyKeys.detail(permissionKey),
    queryFn: () => api.getEndpointDependencies(permissionKey),
    enabled: Boolean(permissionKey),
  });
}

/** Most-recent-first, never paginated — the Version history tab. */
export function useEndpointVersions(permissionKey: string) {
  return useQuery({
    queryKey: policyVersionKeys.detail(permissionKey),
    queryFn: () => api.getEndpointVersions(permissionKey),
    enabled: Boolean(permissionKey),
  });
}
