import {
  getNotificationSummaryFixture,
  listNotificationEventsFixture,
} from "./notification-queue.fixtures";
import type {
  NotificationEventListParams,
  NotificationEventListResult,
  NotificationQueueSummary,
} from "./notification-queue.types";

/**
 * The notification queue's API layer — and the whole integration seam.
 *
 * These are the real functions the hooks call; only their bodies are
 * stubbed. Nothing above this file knows the data is fabricated: the hooks,
 * the columns, the tiles, and the loading / error / empty / no-results
 * states are all wired for live endpoints.
 *
 * There is deliberately **no mock server and no artificial latency** — the
 * same choice `registry.api.ts` and `unclassified.api.ts` make, for the same
 * reason. A fake delay would make the loading states look better than they
 * will behave.
 *
 * ## Going live
 *
 * Neither read is its own REST resource — `createResourceApi` does not
 * apply. Replace both bodies with calls through the app's Axios instance:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchNotificationEvents(params: NotificationEventListParams) {
 *   const { data, meta } = await api.get(NOTIFICATION_EVENTS_ENDPOINT, {
 *     params: {
 *       page: params.page,
 *       page_size: params.pageSize,
 *       search: params.search,
 *       state: params.state,
 *     },
 *   });
 *   return { rows: data, total: meta.count };
 * }
 *
 * export async function fetchNotificationSummary() {
 *   const { data } = await api.get(NOTIFICATION_SUMMARY_ENDPOINT);
 *   return data;
 * }
 * ```
 *
 * Then delete `notification-queue.fixtures.ts` and this comment.
 *
 * **The server owns the masking, not this app.** `to` must arrive already
 * masked — this module has no endpoint that would ever return a raw address,
 * and must never grow one. See `notification-queue.utils.ts`.
 */

/** `GET /api/v1/notifications/events/` */
export const NOTIFICATION_EVENTS_ENDPOINT = "/api/v1/notifications/events/";

/** `GET /api/v1/notifications/summary/` */
export const NOTIFICATION_SUMMARY_ENDPOINT = "/api/v1/notifications/summary/";

/** One page of the notification queue, newest request first. */
export async function fetchNotificationEvents(
  params: NotificationEventListParams,
): Promise<NotificationEventListResult> {
  return listNotificationEventsFixture(params);
}

/** The three-tile summary above the table. */
export async function fetchNotificationSummary(): Promise<NotificationQueueSummary> {
  return getNotificationSummaryFixture();
}
