import {
  awaitingInspectionCountFixture,
  cancelForwardingEventFixture,
  createForwardingEventFixture,
  listForwardableAttachmentsFixture,
  listForwardingBodiesFixture,
  listForwardingEventsFixture,
  markForwardingEventReadyFixture,
  patchForwardingEventFixture,
} from "./forwarding.fixtures";
import type {
  ForwardableAttachment,
  ForwardingBody,
  ForwardingDraftPayload,
  ForwardingEvent,
} from "./forwarding.types";

/**
 * The forwarding tab's integration seam.
 *
 * No mock server and no artificial latency — the same choice every other
 * `.api.ts` in this app makes. Real functions over fixture data; swap the
 * body for an Axios call and delete `forwarding.fixtures.ts` when the
 * endpoints land.
 *
 * ## Endpoints this file stands in for
 *
 * - `GET  /api/v1/forwarding/complaints/{id}/forwardings/` — every handoff of
 *   this complaint, previous and in-progress.
 * - `POST /api/v1/forwarding/complaints/{id}/forwardings/` — start a new
 *   draft.
 * - `PATCH /api/v1/forwarding/events/{id}/` — edit a draft.
 * - `POST /api/v1/forwarding/events/{id}/ready/` — step 1 → 2. Never a
 *   confirm; the caller still has to visit the preview and confirm steps.
 * - `POST /api/v1/forwarding/events/{id}/cancel/` — drop a draft. Refused
 *   server-side once the event has left `draft`.
 * - `GET  /api/v1/forwarding/bodies/` — the sendable-body directory.
 * - `GET  /api/v1/attachments/complaints/{id}/forwardable/` — cleared files
 *   only; the server does the `isCertifiedClean` filtering, not this client.
 */

/** `GET /forwarding/bodies/` */
export async function fetchForwardingBodies(): Promise<ForwardingBody[]> {
  return listForwardingBodiesFixture();
}

/** `GET /forwarding/complaints/{id}/forwardings/` */
export async function fetchForwardingEvents(
  complaintId: string,
): Promise<ForwardingEvent[]> {
  return listForwardingEventsFixture(complaintId);
}

/** `POST /forwarding/complaints/{id}/forwardings/` */
export async function createForwardingDraft(
  complaintId: string,
  payload: ForwardingDraftPayload,
): Promise<ForwardingEvent> {
  return createForwardingEventFixture(complaintId, payload);
}

/** `PATCH /forwarding/events/{id}/` */
export async function updateForwardingDraft(
  eventId: string,
  payload: ForwardingDraftPayload,
): Promise<ForwardingEvent> {
  return patchForwardingEventFixture(eventId, payload);
}

/**
 * `POST /forwarding/events/{id}/ready/`
 *
 * Flips `draft` → `ready` and nothing else — it does not send, and it does
 * not require confirmation. The caller navigates to
 * `/forwarding/{eventId}/preview` afterward; that route owns steps 3 and 4.
 */
export async function markForwardingDraftReady(
  eventId: string,
): Promise<ForwardingEvent> {
  return markForwardingEventReadyFixture(eventId);
}

/**
 * `POST /forwarding/events/{id}/cancel/`
 *
 * Only ever called on a `draft` from this tab. Cancelling after confirmation
 * is a different, much riskier act this screen never attempts — see the
 * module doc on `forwarding.tsx`.
 */
export async function cancelForwardingDraft(eventId: string): Promise<void> {
  cancelForwardingEventFixture(eventId);
}

/**
 * `GET /attachments/complaints/{id}/forwardable/`
 *
 * The server is the one that decides "forwardable" — it returns only files
 * that have cleared inspection (`isCertifiedClean` or an administrator
 * override). This client never re-derives that from a raw scan `status`.
 */
export async function fetchForwardableAttachments(
  complaintId: string,
): Promise<ForwardableAttachment[]> {
  return listForwardableAttachmentsFixture(complaintId);
}

/**
 * Not a real endpoint — a fixture-only convenience so the panel can state how
 * many files are still held back. A live backend would send this as part of
 * the forwardable-attachments response's `meta`, not as a second call.
 */
export async function fetchAwaitingInspectionCount(
  complaintId: string,
): Promise<number> {
  return awaitingInspectionCountFixture(complaintId);
}
