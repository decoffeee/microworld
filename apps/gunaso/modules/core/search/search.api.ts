import { searchComplaintsFixture } from "./search.fixtures";
import type { SearchResponse } from "./search.types";

/**
 * The search module's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook and the three result
 * states (before-query, no-matches, results) are all wired for a live
 * endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the
 * same choice `dashboard.api.ts` and `registry.api.ts` make, for the same
 * reason. A fake delay would make the loading state look better than it will
 * behave.
 *
 * ## Going live
 *
 * This is a read over two fields, not a REST collection, so `createResourceApi`
 * does not apply — there is no `create/update/remove` here, and there never
 * will be; this screen navigates to a record, it does not act on one. One GET:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function searchComplaints(q: string): Promise<SearchResponse> {
 *   const { data } = await api.get<SearchResponse>(SEARCH_ENDPOINT, {
 *     params: { q },
 *   });
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again here. Then delete
 * `search.fixtures.ts` and this comment.
 *
 * **This is not the richer search.** Content, geography, category, and date
 * range live behind the registry's filtered list (`registry.api.ts`,
 * `ComplaintListParams`), not here. If a future endpoint widens `q` to those
 * fields, that is a new module's contract to write, not a quiet change to this
 * one — the permanent scope label on the page would become a lie the day the
 * backend outgrew it silently.
 */

/** `GET /search/complaints/?q=` */
export const SEARCH_ENDPOINT = "/search/complaints/";

/** Complaint ID and title matches for `q`. Empty `q` is the caller's job to avoid. */
export async function searchComplaints(q: string): Promise<SearchResponse> {
  const results = searchComplaintsFixture(q);
  return { results, total: results.length };
}
