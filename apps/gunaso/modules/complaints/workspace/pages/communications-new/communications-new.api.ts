import {
  createFeedbackFixture,
  createSupplementFixture,
  getFeedbackFixture,
} from "./communications-new.fixtures";
import type {
  FeedbackFormValues,
  FeedbackRecord,
  SupplementFormValues,
  SupplementRecord,
} from "./communications-new.types";

/**
 * This page's API layer — the integration seam.
 *
 * Real functions, fixture bodies, no mock server and no artificial latency —
 * the same choice `workspace.api.ts` and the sibling `communications.api.ts`
 * make: a fake delay makes the loading states look better than they will
 * actually behave.
 *
 * ## Going live
 *
 * - `POST /api/v1/communications/complaints/{id}/supplements/`
 * - `GET /api/v1/communications/complaints/{id}/feedback/`
 * - `POST /api/v1/communications/complaints/{id}/feedback/`
 *
 * Swap each fixture call below for the matching request, then delete
 * `communications-new.fixtures.ts`; this file is the only importer.
 *
 * ## The one thing the swap must preserve
 *
 * `recordFeedback` must surface a **distinguishable** refusal when feedback
 * already exists — the caller (`useRecordFeedback` in `.hooks.ts`) shows this
 * as a plain "already recorded" message, not a generic save failure, because
 * a clerk who hits it did nothing wrong: the form should not have been open.
 * If the real endpoint answers with a structured error code instead of a
 * thrown string, translate it here so the rest of this page never has to
 * know the wire shape.
 */

export async function recordSupplement(
  complaintId: string,
  values: SupplementFormValues,
): Promise<SupplementRecord> {
  return createSupplementFixture(complaintId, values);
}

/**
 * `GET /api/v1/communications/complaints/{id}/feedback/`
 *
 * `null` is a real answer — "not yet recorded" — not a loading state and not
 * an error. Callers must branch on the value, never treat a `null` result as
 * a failed fetch.
 */
export async function fetchExistingFeedback(
  complaintId: string,
): Promise<FeedbackRecord | null> {
  return getFeedbackFixture(complaintId);
}

export async function recordFeedback(
  complaintId: string,
  values: FeedbackFormValues,
): Promise<FeedbackRecord> {
  return createFeedbackFixture(complaintId, values);
}
