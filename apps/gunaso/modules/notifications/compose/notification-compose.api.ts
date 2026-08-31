import {
  archiveNotificationFixture,
  cancelNotificationFixture,
  getComplaintContextFixture,
  getNotificationEventFixture,
  listOccurrencesFixture,
  listTemplatesFixture,
  pollNotificationEventFixture,
  queueNotificationFixture,
} from "./notification-compose.fixtures";
import type {
  ComplaintOccurrence,
  NotificationComplaintContext,
  NotificationComposeFormValues,
  NotificationEvent,
  NotificationTemplate,
} from "./notification-compose.types";

/**
 * The notification module's API layer — and the whole integration seam.
 *
 * Real functions, fixture bodies, no mock server, no artificial latency — the
 * same choice `registry.api.ts` makes and for the same reason: a fake delay
 * would make the loading states look better than they will behave.
 *
 * ## Going live
 *
 * `createResourceApi` from `@peppermint/admin` covers `fetchNotificationEvent`
 * directly. `queueNotification` stays a bespoke two-step call (create, then
 * queue) rather than a plain `create`, because the compose screen's "Queue it"
 * is deliberately the act that both creates the record and requests delivery in
 * one operator gesture — nothing in this system sends anything by itself (see
 * the module's `docs/AI.md`).
 */

export const NOTIFICATION_EVENTS_ENDPOINT = "/notifications/events/";

/** `GET /notifications/templates/` */
export async function fetchTemplates(): Promise<NotificationTemplate[]> {
  return listTemplatesFixture();
}

/**
 * Not one of the endpoints named in the dispatch — the compose form needs a
 * read of the complaint to resolve template variables and render the header,
 * and this module deliberately does not import the registry module's types or
 * API for it (see `.types.ts` → `NotificationComplaintContext`). Modelled as
 * `GET /complaints/{id}/` returning the trimmed shape this module needs.
 */
export async function fetchComplaintContext(
  complaintId: string,
): Promise<NotificationComplaintContext> {
  return getComplaintContextFixture(complaintId);
}

/**
 * Not named in the dispatch either — "what is this about?" needs a list of
 * candidate occurrences to pick from. Modelled as
 * `GET /complaints/{id}/occurrences/`.
 */
export async function fetchOccurrences(
  complaintId: string,
): Promise<ComplaintOccurrence[]> {
  return listOccurrencesFixture(complaintId);
}

/** `GET /notifications/events/{id}/` */
export async function fetchNotificationEvent(
  id: string,
): Promise<NotificationEvent> {
  return getNotificationEventFixture(id);
}

/**
 * The detail page's poll. Distinct from `fetchNotificationEvent` only in the
 * fixture layer, where it is what advances the stubbed lifecycle — see
 * `pollNotificationEventFixture`'s own comment. The real endpoint is the same
 * `GET /notifications/events/{id}/` either way.
 */
export async function pollNotificationEvent(
  id: string,
): Promise<NotificationEvent> {
  return pollNotificationEventFixture(id);
}

/**
 * `POST /notifications/events/` then `POST /notifications/events/{id}/queue/`.
 *
 * **Recipients and the rendered body freeze here.** Nothing past this call ever
 * rewrites `recipients`, `subject`, or `body` on the returned event — a later
 * template edit or directory change is invisible to it, and a retry re-sends
 * exactly what this call produced (see `.types.ts` → `NotificationEvent`).
 */
export async function queueNotification(
  complaintId: string,
  values: NotificationComposeFormValues,
  template: NotificationTemplate,
): Promise<NotificationEvent> {
  return queueNotificationFixture(complaintId, values, template);
}

/**
 * `POST /notifications/events/{id}/cancel/`
 *
 * Refused once sending has started — the caller must re-read the event on
 * failure rather than assume the cancel took effect.
 */
export async function cancelNotification(
  id: string,
): Promise<NotificationEvent> {
  return cancelNotificationFixture(id);
}

/**
 * `POST /notifications/events/{id}/archive/`
 *
 * Refused unless the event has settled (`sent`, `permanent_failure`, or
 * `cancelled`).
 */
export async function archiveNotification(
  id: string,
): Promise<NotificationEvent> {
  return archiveNotificationFixture(id);
}
