import { listForwardingEventsFixture } from "./forwarding-queue.fixtures";
import type {
  ForwardingEventListParams,
  ForwardingEventListResult,
} from "./forwarding-queue.types";

/**
 * The forwarding queue's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the columns, and the
 * loading / error / empty / no-results states are all wired for a live
 * endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the
 * same choice `registry.api.ts` makes, for the same reason. A fake delay would
 * make the loading states look better than they will behave.
 *
 * ## Going live
 *
 * This is a REST collection, so `createResourceApi` from `@peppermint/admin`
 * applies once the backend lands:
 *
 * ```ts
 * import { createResourceApi } from "@peppermint/admin";
 * import { api } from "@/lib/api";
 *
 * export const forwardingEventsApi = createResourceApi<ForwardingEvent>({
 *   client: api,
 *   basePath: FORWARDING_EVENTS_ENDPOINT,
 * });
 * ```
 *
 * Delete `forwarding-queue.fixtures.ts` and this comment once it is wired.
 */

/** `GET /forwarding/events/?page=1&page_size=20&view=in_flight` */
export const FORWARDING_EVENTS_ENDPOINT = "/forwarding/events/";

/** One page of the queue, newest-queued first. */
export async function fetchForwardingEvents(
  params: ForwardingEventListParams,
): Promise<ForwardingEventListResult> {
  return listForwardingEventsFixture(params);
}
