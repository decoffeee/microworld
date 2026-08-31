"use client";

import { createQueryKeys } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import { fetchComplaints } from "./registry.api";
import type {
  ComplaintListParams,
  ComplaintStatus,
  IdentityMode,
  SourceChannel,
} from "./registry.types";

/**
 * Query keys and the one read behind the page.
 *
 * Array-form keys from the framework factory, so `registryKeys.lists()`
 * invalidates every filter variant at once — see `usage-doc/admin/primitives.md`.
 */
export const registryKeys = createQueryKeys("registry");

/**
 * Translates `DataTableWrapper`'s generic query params into the endpoint's own.
 *
 * The shell's store speaks `{ page, pageSize, search, sort, filters }`, where
 * `filters` is an untyped bag keyed by column. This is the one place that knows
 * which keys the registry endpoint accepts and what they mean, so a typo in a
 * column `key` fails here rather than being sent to the server verbatim.
 *
 * Every filter is read as a single value, never an array — UC-003 is explicit
 * that the enum filters take one each.
 */
export function toComplaintListParams(
  params?: QueryParams,
): ComplaintListParams {
  const filters = params?.filters ?? {};
  const read = <T extends string>(key: string): T | undefined => {
    const value = filters[key];
    return typeof value === "string" && value.length > 0
      ? (value as T)
      : undefined;
  };

  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
    status: read<ComplaintStatus>("status"),
    sourceChannel: read<SourceChannel>("sourceChannel"),
    identityMode: read<IdentityMode>("identityMode"),
    registeredAt: read("registeredAt"),
    fiscalYear: read("fiscalYear"),
  };
}

/**
 * The registry list. Handed to `DataTableShell` as its `queryGetFn`, so the
 * shell owns paging, debouncing, and the query key — this only maps and fetches.
 */
export async function fetchComplaintsPage(params?: QueryParams) {
  return fetchComplaints(toComplaintListParams(params));
}
