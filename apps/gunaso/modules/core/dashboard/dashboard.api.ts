import { buildOverviewFixture, buildTodayFixture } from "./dashboard.fixtures";
import type {
  DashboardOverview,
  DashboardRange,
  TodaySnapshot,
} from "./dashboard.types";

/**
 * The dashboard's API layer — and the whole integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated: the hooks, the tiles,
 * and the loading / error / empty states are all wired for a live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency.** A fake
 * delay would make the loading states look better than they will behave, which
 * is the one thing a stub must not do.
 *
 * ## Going live
 *
 * The dashboard is a computed read, not a REST collection, so `createResourceApi`
 * does not apply — its `list/get/create/update/remove` surface has no meaning
 * here. Two endpoints, two GETs. When they exist:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchDashboardOverview(range: DashboardRange) {
 *   const { data } = await api.get<DashboardOverview>(OVERVIEW_ENDPOINT, {
 *     params: { range },
 *   });
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again here. Then delete
 * `dashboard.fixtures.ts` and this comment.
 */

/** `GET /dashboard/overview/?range=12m` */
export const OVERVIEW_ENDPOINT = "/dashboard/overview/";

/** `GET /dashboard/today/` */
export const TODAY_ENDPOINT = "/dashboard/today/";

/** Overall stats for one window — everything the bento grid renders. */
export async function fetchDashboardOverview(
  range: DashboardRange,
): Promise<DashboardOverview> {
  return buildOverviewFixture(range);
}

/** Today's counters and current queue depths — everything the rail renders. */
export async function fetchTodaySnapshot(): Promise<TodaySnapshot> {
  return buildTodayFixture();
}
