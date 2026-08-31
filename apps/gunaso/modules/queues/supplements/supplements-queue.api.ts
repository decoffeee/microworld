import { buildSupplementsQueueFixture } from "./supplements-queue.fixtures";
import type { SupplementQueueItem } from "./supplements-queue.types";

/**
 * The supplements queue's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the card, and the
 * loading / error / empty states are all wired for a live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — a fake
 * delay would make the loading state look better than it will behave, which is
 * the one thing a stub must not do.
 *
 * ## Going live
 *
 * A read-only, server-filtered view — membership is "attached to a
 * complaint's communications and not yet moderated" and the sort is
 * received-at, oldest first — so `createResourceApi` does not apply. One GET.
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchSupplementsQueue() {
 *   const { data } = await api.get<SupplementQueueItem[]>(
 *     SUPPLEMENTS_QUEUE_ENDPOINT,
 *   );
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the
 * configured instance in `lib/api.ts` — do not unwrap it again here. Then
 * delete `supplements-queue.fixtures.ts` and this comment.
 */

/**
 * `GET /api/v1/communications/moderation/queue/`
 *
 * The server owns membership (unmoderated supplements only) and the sort
 * (received-at, oldest first) — this module only asks and renders what comes
 * back. Naming: this is the moderation queue's *read* surface for staff, not
 * the console's moderation actions — those are UC-021's endpoints, on a
 * different route entirely.
 */
export const SUPPLEMENTS_QUEUE_ENDPOINT =
  "/api/v1/communications/moderation/queue/";

/** Every supplement currently awaiting a moderation decision, oldest first. */
export async function fetchSupplementsQueue(): Promise<SupplementQueueItem[]> {
  return buildSupplementsQueueFixture();
}
