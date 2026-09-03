import type {
  EntityRef,
  QueryPreview,
  WatchDetail,
  WatchFormValues,
  WatchListParams,
  WatchListResult,
  WatchQuery,
  WatchScope,
} from "./watches.types";
import {
  archiveWatchFixture,
  createWatchFixture,
  duplicateWatchFixture,
  getWatchFixture,
  listWatchesFixture,
  pauseWatchFixture,
  previewQueryFixture,
  restoreWatchFixture,
  resumeWatchFixture,
  searchEntitiesFixture,
  updateWatchFixture,
} from "./watches.fixtures";

/**
 * The Watches API layer — and the whole integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated: the hooks, the columns,
 * the form, and every loading / error / empty / not-found state are wired for a
 * live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the same
 * choice `brief.api.ts` makes. A fake delay would make the loading states look
 * better than they will behave, which is the one thing a stub must not do.
 *
 * ## Going live
 *
 * A watch *is* a REST collection, so `createResourceApi` from `@peppermint/admin`
 * applies and should replace most of this file rather than sit beside it:
 *
 * ```ts
 * import { createResourceApi } from "@peppermint/admin";
 * import { api } from "@/lib/api";
 *
 * export const watchesApi = createResourceApi<Watch, WatchFormValues>({
 *   client: api,
 *   basePath: WATCHES_ENDPOINT,
 * });
 * ```
 *
 * It brings the `meta.count → total` remap and DRF `ordering` with it, and its
 * `.action(verb)` covers pause, resume, archive, restore and duplicate. The
 * `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again.
 *
 * `previewQuery` and `searchEntities` stay hand-written: neither is a verb on a
 * record. Then delete `watches.fixtures.ts` and this comment.
 *
 * **There is no delete.** Archive is the end of a watch's life, and it is
 * reversible. Do not add a `remove` — a watch is what every story and signal
 * under it points at.
 */

/** `GET /watches/?page=1&page_size=20&status=active` */
export const WATCHES_ENDPOINT = "/watches/";

/**
 * `GET /entities/?q=`
 *
 * Lives here until the Entities module exists, and moves to it when it does.
 * The picker in the watch form is the only caller today.
 */
export const ENTITIES_ENDPOINT = "/entities/";

/**
 * One page of watches.
 *
 * Default ordering is `status,name` — active first, then alphabetical. A list of
 * watches is read to find one, not to see what changed last, so recency is the
 * wrong default here even though it is right on the stories list.
 */
export async function fetchWatches(
  params: WatchListParams,
): Promise<WatchListResult> {
  return listWatchesFixture(params);
}

/** `GET /watches/{id}/` — 404 is a real answer; the page renders not-found. */
export async function fetchWatch(id: string): Promise<WatchDetail> {
  return getWatchFixture(id);
}

/** `POST /watches/` */
export async function createWatch(
  values: WatchFormValues,
): Promise<WatchDetail> {
  return createWatchFixture(values);
}

/**
 * `PATCH /watches/{id}/`
 *
 * Sends the whole form body. The server appends the change to `history` — the
 * frontend never writes a history row, because it does not know what the server
 * considers a change.
 */
export async function updateWatch(
  id: string,
  values: WatchFormValues,
): Promise<WatchDetail> {
  return updateWatchFixture(id, values);
}

/** `POST /watches/{id}/pause/` — collection stops; everything collected stays. */
export async function pauseWatch(id: string): Promise<WatchDetail> {
  return pauseWatchFixture(id);
}

/** `POST /watches/{id}/resume/` */
export async function resumeWatch(id: string): Promise<WatchDetail> {
  return resumeWatchFixture(id);
}

/**
 * `POST /watches/{id}/archive/` with `{ reason }`.
 *
 * The reason is required and kept: an archived watch stops feeding a brief, six
 * stories and two signals, and "why did this stop updating in September" is the
 * question someone asks in November.
 */
export async function archiveWatch(
  id: string,
  reason: string,
): Promise<WatchDetail> {
  return archiveWatchFixture(id, reason);
}

/** `POST /watches/{id}/restore/` — back to `paused`, never straight to active. */
export async function restoreWatch(id: string): Promise<WatchDetail> {
  return restoreWatchFixture(id);
}

/**
 * `POST /watches/{id}/duplicate/`
 *
 * Returns the copy, named "Copy of …" and **paused**. A duplicate that started
 * collecting on creation would double-count its subject against the original
 * for as long as it took someone to notice.
 */
export async function duplicateWatch(id: string): Promise<WatchDetail> {
  return duplicateWatchFixture(id);
}

/**
 * `POST /watches/preview/` with the query and the scope.
 *
 * Not a record verb — it runs against an unsaved draft, which is the whole
 * point. Answers "what would this have collected in the last seven days".
 */
export async function previewQuery(
  query: WatchQuery,
  scope: WatchScope,
): Promise<QueryPreview> {
  return previewQueryFixture(query, scope);
}

/** `GET /entities/?q=` — at most ten, for the form's picker. */
export async function searchEntities(q: string): Promise<EntityRef[]> {
  return searchEntitiesFixture(q);
}
