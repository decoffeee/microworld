import { buildBriefFixture } from "./brief.fixtures";
import type { BriefRange, BriefSnapshot } from "./brief.types";

/**
 * The Brief's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the board, and the
 * loading / error / empty states are all wired for a live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency.** A fake
 * delay would make the loading state look better than it will behave, which is
 * the one thing a stub must not do.
 *
 * ## Going live
 *
 * The brief is a computed read, not a REST collection, so `createResourceApi`
 * does not apply — its `list/get/create/update/remove` surface has no meaning
 * here. One endpoint, one GET. When it exists:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchBrief(range: BriefRange): Promise<BriefSnapshot> {
 *   const { data } = await api.get<BriefSnapshot>(BRIEF_ENDPOINT, {
 *     params: { range },
 *   });
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again here. Then delete
 * `brief.fixtures.ts` and this comment.
 */

/** `GET /brief/?range=30d` */
export const BRIEF_ENDPOINT = "/brief/";

/** Everything the board renders, for one window. */
export async function fetchBrief(range: BriefRange): Promise<BriefSnapshot> {
  return buildBriefFixture(range);
}
