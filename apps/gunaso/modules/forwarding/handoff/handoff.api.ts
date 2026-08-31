import {
  archiveHandoffFixture,
  cancelHandoffFixture,
  confirmHandoffFixture,
  getHandoffEventFixture,
  getHandoffPreviewFixture,
  listHandoffAttemptsFixture,
  listReferencedEvidenceFixture,
  returnHandoffToDraftFixture,
} from "./handoff.fixtures";
import type {
  DeliveryAttempt,
  HandoffEvent,
  HandoffPreview,
  ReferencedEvidenceItem,
} from "./handoff.types";

/**
 * The handoff module's integration seam.
 *
 * Every function body below is a fixture read. No mock server and no
 * artificial latency — the same choice `dashboard.api.ts`, `registry.api.ts`
 * and `workspace.api.ts` all make. Swap a body for the documented `api.get` /
 * `api.post` call and delete `handoff.fixtures.ts`; nothing above this file
 * moves.
 *
 * `createResourceApi` is deliberately **not** used here. A handoff event is
 * not a REST collection an operator lists and edits — it has one read shape
 * (`get`), one read-only sub-resource (`attempts`), and four narrow verbs
 * (`confirm`, `cancel`, `archive`, `return-to-draft`), each with its own
 * refusal semantics that a generic `update` would blur.
 *
 * ## Two things the swap must preserve
 *
 * **Confirm is throttled 60/h server-side, and this client never auto-retries
 * it.** A 429 here is not a fetch to redo — it is "wait", and the caller
 * (`useConfirmHandoff` in `handoff.hooks.ts`) sets `retry: false` explicitly
 * rather than relying on a default.
 *
 * **Cancel can be refused.** The refusal is not an exceptional case to log and
 * move past — it is the expected outcome once the worker has started sending,
 * and the UI must show it as a plain fact, not swallow it as an error.
 */

/** `GET /api/v1/forwarding/events/{id}/` */
export async function fetchHandoffEvent(id: string): Promise<HandoffEvent> {
  return getHandoffEventFixture(id);
}

/** `GET /forwarding/events/{id}/preview/` */
export async function fetchHandoffPreview(id: string): Promise<HandoffPreview> {
  return getHandoffPreviewFixture(id);
}

/** `GET /forwarding/events/{id}/attempts/` */
export async function fetchHandoffAttempts(
  id: string,
): Promise<DeliveryAttempt[]> {
  return listHandoffAttemptsFixture(id);
}

/** `GET /forwarding/events/{id}/attachments/` — names only, never bytes. */
export async function fetchReferencedEvidence(
  id: string,
): Promise<ReferencedEvidenceItem[]> {
  return listReferencedEvidenceFixture(id);
}

/**
 * `POST /forwarding/events/{id}/confirm/`
 *
 * Hands the grievance to the external office. There is no undo — only
 * `cancelHandoff` before the worker picks it up, and that is a race the
 * operator should not plan on winning.
 */
export async function confirmHandoff(
  id: string,
  reason: string,
): Promise<HandoffEvent> {
  return confirmHandoffFixture(id, reason);
}

/** `POST /forwarding/events/{id}/cancel/` — refused once sending has started. */
export async function cancelHandoff(
  id: string,
  reason: string,
): Promise<HandoffEvent> {
  return cancelHandoffFixture(id, reason);
}

/** `POST /forwarding/events/{id}/archive/` — only once the event has settled. */
export async function archiveHandoff(id: string): Promise<HandoffEvent> {
  return archiveHandoffFixture(id);
}

/**
 * `POST /forwarding/events/{id}/return-to-draft/`
 *
 * Only legal while `status === "ready"`. Returns the complaint id so the
 * preview page can navigate back to the draft it came from.
 */
export async function returnHandoffToDraft(
  id: string,
): Promise<{ complaintId: string }> {
  return returnHandoffToDraftFixture(id);
}
