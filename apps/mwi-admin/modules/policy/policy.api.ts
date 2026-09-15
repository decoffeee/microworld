import * as fixtures from "./policy.fixtures";
import type {
  PolicyApplication,
  PolicyApplicationDetail,
  PolicyChangeLog,
  PolicyDependencies,
  PolicyEndpoint,
  PolicyEndpointVersion,
  PermissionTreeApp,
} from "./policy.types";

/**
 * The registry's API layer — and its integration seam.
 *
 * Real signatures, stubbed bodies. Nothing above this file knows the data is
 * fabricated. **Delete `policy.fixtures.ts` in the same commit that swaps
 * these bodies** (Phase 10).
 *
 * ## All seven endpoints, all read-only
 *
 * `policy_engine` §"7 endpoints, all this app's, all read-only." There is no
 * mutation function in this file, and there never will be — a write control on
 * this screen would be a lie about what the API can do.
 *
 * ## The one rule every function here obeys
 *
 * **`permission_key` is one URL segment with dots in it, sent raw.**
 * `authenticate.user.delete`, never `encodeURIComponent`'d — §"The route param
 * has dots in it" is explicit that the escaped form is wrong. A template
 * literal does this correctly by default; the risk is a well-meaning
 * `encodeURIComponent` added later, so it is called out at every call site
 * below rather than assumed obvious.
 *
 * ## Pagination — two endpoints only
 *
 * `GET /apps/` and the changelog paginate; the other five return a bare array
 * with `meta: {}`. Both paginated calls go through `listParams()` and
 * translate an out-of-range `?page=` 404 into an empty page — the same
 * `isPageOutOfRange` pattern `customers.api.ts` uses — so a stale rail page or
 * changelog page degrades to "nothing here" rather than a request-failed
 * screen.
 */

// ─── Applications ────────────────────────────────────────────────────────────

/**
 * `GET /policy/apps/` — paginated.
 *
 * ```ts
 * import { isPageOutOfRange, listParams } from "@/lib/pagination";
 * import { policyErrorStatus } from "./policy.constants";
 *
 * export async function listApplications(page: number, pageSize: number) {
 *   try {
 *     const { data, meta } = await api.get<PolicyApplication[]>(
 *       "/policy/apps/",
 *       { params: listParams({ page, pageSize }) },
 *     );
 *     return { rows: data, total: meta.count ?? 0 };
 *   } catch (error) {
 *     if (isPageOutOfRange(policyErrorStatus(error), page)) {
 *       return { rows: [], total: 0 };
 *     }
 *     throw error;
 *   }
 * }
 * ```
 */
export async function listApplications(
  page: number,
  pageSize: number,
): Promise<{ rows: PolicyApplication[]; total: number }> {
  return fixtures.listApplications(page, pageSize);
}

/**
 * `GET /policy/apps/<app_key>/` — not paginated, unlike the list.
 *
 * `NOT_FOUND` (404) for an unregistered `app_key` — the caller shows "not
 * registered", not a crash (`policy_engine_flows.md`, step 4).
 *
 * ```ts
 * const { data } = await api.get<PolicyApplicationDetail>(
 *   `/policy/apps/${appKey}/`,
 * );
 * return data;
 * ```
 */
export async function getApplication(
  appKey: string,
): Promise<PolicyApplicationDetail> {
  return fixtures.getApplication(appKey);
}

// ─── The permission tree ──────────────────────────────────────────────────────

/**
 * `GET /policy/permissions/tree/` — not paginated, the whole tree in one call.
 *
 * `?app=<app_key>` restricts to one application; `?include_inactive=true` adds
 * retired permissions and deprecated categories. **The tree is curated, not
 * the inventory** — §"The tree is not the inventory": an endpoint with no
 * UI-visible category mapping is silently absent here though it still exists
 * in the registry. Never present a count from this response as the endpoint
 * total.
 *
 * ```ts
 * const { data } = await api.get<PermissionTreeApp[]>(
 *   "/policy/permissions/tree/",
 *   { params: { app: appKey, include_inactive: includeInactive || undefined } },
 * );
 * return data;
 * ```
 */
export async function getPermissionTree(
  appKey: string | null,
  includeInactive: boolean,
): Promise<PermissionTreeApp[]> {
  return fixtures.getPermissionTree(appKey, includeInactive);
}

// ─── One endpoint ─────────────────────────────────────────────────────────────

/**
 * `GET /policy/endpoints/<permission_key>/`.
 *
 * `NOT_FOUND` (404) for a key that was never registered — endpoints retire via
 * deprecation, never deletion, so a 404 here means a typo or a key from
 * another environment. When `is_deprecated` is true, `sunset_at` and
 * `replaced_by_permission_key` drive the retirement banner.
 *
 * ```ts
 * // permissionKey is one raw URL segment — never encodeURIComponent'd.
 * const { data } = await api.get<PolicyEndpoint>(
 *   `/policy/endpoints/${permissionKey}/`,
 * );
 * return data;
 * ```
 */
export async function getEndpoint(
  permissionKey: string,
): Promise<PolicyEndpoint> {
  return fixtures.getEndpoint(permissionKey);
}

/**
 * `GET /policy/endpoints/<permission_key>/dependencies/`.
 *
 * **The response is `{ forward, backward }`, an object, not an array.**
 * `forward` = what this endpoint requires; `backward` = what would break if it
 * were removed — §"A UI revoking a permission should warn using `backward`."
 *
 * ```ts
 * const { data } = await api.get<PolicyDependencies>(
 *   `/policy/endpoints/${permissionKey}/dependencies/`,
 * );
 * return data;
 * ```
 */
export async function getEndpointDependencies(
  permissionKey: string,
): Promise<PolicyDependencies> {
  return fixtures.getEndpointDependencies(permissionKey);
}

/**
 * `GET /policy/endpoints/<permission_key>/versions/` — not paginated.
 *
 * Most-recent-first, never deleted, exactly one `is_current: true` — derived
 * server-side from `version === endpoint.current_version`, not stored.
 *
 * ```ts
 * const { data } = await api.get<PolicyEndpointVersion[]>(
 *   `/policy/endpoints/${permissionKey}/versions/`,
 * );
 * return data;
 * ```
 */
export async function getEndpointVersions(
  permissionKey: string,
): Promise<PolicyEndpointVersion[]> {
  return fixtures.getEndpointVersions(permissionKey);
}

/**
 * `GET /policy/endpoints/<permission_key>/changelog/` — the only paginated
 * sub-resource, append-only.
 *
 * ```ts
 * try {
 *   const { data, meta } = await api.get<PolicyChangeLog[]>(
 *     `/policy/endpoints/${permissionKey}/changelog/`,
 *     { params: listParams({ page, pageSize }) },
 *   );
 *   return { rows: data, total: meta.count ?? 0 };
 * } catch (error) {
 *   if (isPageOutOfRange(policyErrorStatus(error), page)) {
 *     return { rows: [], total: 0 };
 *   }
 *   throw error;
 * }
 * ```
 */
export async function getEndpointChangelog(
  permissionKey: string,
  page: number,
  pageSize: number,
): Promise<{ rows: PolicyChangeLog[]; total: number }> {
  return fixtures.getEndpointChangelog(permissionKey, page, pageSize);
}
