import {
  activateNoteFixture,
  archiveResponseFixture,
  correctResponseFixture,
  createNoteFixture,
  createResponseFixture,
  getFeedbackFixture,
  listNotesFixture,
  listResponsesFixture,
  listSupplementsFixture,
  publishResponseFixture,
  readyResponseFixture,
  returnResponseToDraftFixture,
} from "./communications.fixtures";
import type {
  Feedback,
  InternalNote,
  NoteFormValues,
  PublicResponse,
  ResponseFormValues,
  Supplement,
} from "./communications.types";

/**
 * The Communications tab's API layer.
 *
 * Four feeds, four base paths, all scoped under one complaint. No mock
 * server and no artificial latency — the same choice `workspace.api.ts`
 * makes, for the same reason: a fake delay makes the loading states look
 * better than they will actually behave.
 *
 * ## Going live
 *
 * Swap each fixture call below for the matching request. The routes are
 * written to the real shape already:
 *
 * - `GET/POST /api/v1/communications/complaints/{id}/notes/`
 * - `GET/POST /api/v1/communications/complaints/{id}/responses/`
 * - `GET/POST /api/v1/communications/complaints/{id}/supplements/`
 * - `GET/POST /api/v1/communications/complaints/{id}/feedback/`
 * - `POST /api/v1/communications/notes/{id}/activate/`
 * - `POST /api/v1/communications/responses/{id}/ready/`
 * - `POST /api/v1/communications/responses/{id}/publish/`
 * - `POST /api/v1/communications/responses/{id}/return-to-draft/`
 * - `POST /api/v1/communications/responses/{id}/archive/`
 *
 * Then delete `communications.fixtures.ts`; this file is the only importer.
 *
 * ## The one thing the swap must preserve
 *
 * A response's visibility (`isPubliclyVisible`) and its lifecycle
 * (`status`) are two different fields on the wire, exactly as they are two
 * different fields here. If the real serializer ever collapses them into
 * one, this whole tab needs re-deriving from scratch — do not paper over it
 * with a client-side re-split.
 */

// ── Internal notes ──────────────────────────────────────────────────────

export async function fetchNotes(complaintId: string): Promise<InternalNote[]> {
  return listNotesFixture(complaintId);
}

/** No reason required — staff-only from the moment it exists. */
export async function writeNote(
  complaintId: string,
  values: NoteFormValues,
): Promise<InternalNote> {
  return createNoteFixture(complaintId, values);
}

export async function activateNote(
  complaintId: string,
  noteId: string,
): Promise<InternalNote> {
  return activateNoteFixture(complaintId, noteId);
}

// ── Public responses ─────────────────────────────────────────────────────

export async function fetchResponses(
  complaintId: string,
): Promise<PublicResponse[]> {
  return listResponsesFixture(complaintId);
}

export async function composeResponse(
  complaintId: string,
  values: ResponseFormValues,
): Promise<PublicResponse> {
  return createResponseFixture(complaintId, values);
}

export async function markResponseReady(
  complaintId: string,
  responseId: string,
): Promise<PublicResponse> {
  return readyResponseFixture(complaintId, responseId);
}

export async function publishResponse(
  complaintId: string,
  responseId: string,
): Promise<PublicResponse> {
  return publishResponseFixture(complaintId, responseId);
}

export async function returnResponseToDraft(
  complaintId: string,
  responseId: string,
): Promise<PublicResponse> {
  return returnResponseToDraftFixture(complaintId, responseId);
}

export async function correctResponse(
  complaintId: string,
  responseId: string,
  values: ResponseFormValues,
): Promise<PublicResponse> {
  return correctResponseFixture(complaintId, responseId, values);
}

export async function archiveResponse(
  complaintId: string,
  responseId: string,
): Promise<PublicResponse> {
  return archiveResponseFixture(complaintId, responseId);
}

// ── Supplements ──────────────────────────────────────────────────────────

export async function fetchSupplements(
  complaintId: string,
): Promise<Supplement[]> {
  return listSupplementsFixture(complaintId);
}

// ── Feedback ─────────────────────────────────────────────────────────────

export async function fetchFeedback(
  complaintId: string,
): Promise<Feedback | null> {
  return getFeedbackFixture(complaintId);
}
