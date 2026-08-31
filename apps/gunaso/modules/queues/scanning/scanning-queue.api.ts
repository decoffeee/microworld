import { listScanQueueFixture } from "./scanning-queue.fixtures";
import type {
  ScanQueueListParams,
  ScanQueueListResult,
} from "./scanning-queue.types";

/**
 * The scanning queue's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the columns, and the
 * loading / empty / no-results / request-failed states are all wired for a
 * live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the
 * same choice `registry.api.ts` and `unclassified.api.ts` make, for the same
 * reason. A fake delay would make the loading states look better than they
 * will behave.
 *
 * ## Going live
 *
 * This is a read-only, server-filtered view over the attachment collection,
 * not its own REST resource — `createResourceApi` does not apply, because
 * there is no create/update/delete here (see the module doc comment in
 * `scanning-queue.tsx` for why this queue has no release control at all).
 * Replace this file's body with a call to the app's Axios instance:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchScanQueue(params: ScanQueueListParams) {
 *   const { data, meta } = await api.get(SCAN_QUEUE_ENDPOINT, {
 *     params: {
 *       page: params.page,
 *       page_size: params.pageSize,
 *       search: params.search,
 *       ordering: "-waiting_days",
 *     },
 *   });
 *   return { rows: data, total: meta.count };
 * }
 * ```
 *
 * Then delete `scanning-queue.fixtures.ts` and this comment.
 */

/**
 * `GET /api/v1/attachments/scan-queue/`
 *
 * The server owns the membership rule (`is_safe = false`, i.e. no inspection
 * verdict recorded yet) and the sort (oldest upload first) — this module only
 * asks for a page and renders what comes back. Nothing here can clear a row;
 * clearing happens on the attachment's own page, by an administrator.
 */
export const SCAN_QUEUE_ENDPOINT = "/api/v1/attachments/scan-queue/";

/** One page of the scanning queue, oldest upload first. */
export async function fetchScanQueue(
  params: ScanQueueListParams,
): Promise<ScanQueueListResult> {
  return listScanQueueFixture(params);
}
