import { listUnclassifiedFixture } from "./unclassified.fixtures";
import type {
  UnclassifiedListParams,
  UnclassifiedListResult,
} from "./unclassified.types";

/**
 * The unclassified queue's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the columns, and the
 * loading / error / empty / no-results states are all wired for a live
 * endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — see
 * `registry.api.ts` for the reasoning this mirrors.
 *
 * ## Going live
 *
 * This is a read-only, server-filtered view over the complaint collection, not
 * its own REST resource — `createResourceApi` does not apply. Replace this
 * file's body with a call to the app's Axios instance:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchUnclassifiedQueue(params: UnclassifiedListParams) {
 *   const { data, meta } = await api.get(UNCLASSIFIED_QUEUE_ENDPOINT, {
 *     params: {
 *       page: params.page,
 *       page_size: params.pageSize,
 *       search: params.search,
 *       ordering: "-age_days",
 *     },
 *   });
 *   return { rows: data, total: meta.count };
 * }
 * ```
 *
 * Then delete `unclassified.fixtures.ts` and this comment.
 */

/**
 * `GET /api/v1/classifications/queue/unclassified/`
 *
 * The server owns the membership rule (`classification_id IS NULL AND status
 * != 'draft'`) and the sort (oldest registration first) — this module only
 * asks for a page and renders what comes back.
 */
export const UNCLASSIFIED_QUEUE_ENDPOINT =
  "/api/v1/classifications/queue/unclassified/";

/** One page of the unclassified queue, oldest first. */
export async function fetchUnclassifiedQueue(
  params: UnclassifiedListParams,
): Promise<UnclassifiedListResult> {
  return listUnclassifiedFixture(params);
}
