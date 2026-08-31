/**
 * Real work-item (case/task) read fetchers — the backend `work` read surface
 * shared by every module that consumes the work domain (cases, tasks,
 * dashboard, calendar). This file only maps endpoints → typed calls.
 */

import api from "@/lib/api";
import { rehydrateBlobError } from "@/lib/blobError";
import type { WorkListParams } from "./queryKeys";
import type {
  HierarchyPreview,
  Page,
  Paginated,
  WorkActivityEntry,
  WorkAssignment,
  WorkAttachment,
  WorkEvidence,
  WorkItem,
  WorkReviewRound,
  WorkTask,
} from "./types";
import { toPage } from "./mappers";

/** List visible work items (paginated, visibility-filtered by the backend). */
export async function listWorkItems(
  params?: WorkListParams,
): Promise<Page<WorkItem>> {
  const { data } = await api.get<Paginated<WorkItem>>("/api/v1/work/items/", {
    params,
  });
  return toPage(data);
}

/** Read a single work item. Unknown/invisible → 404 WORK_ITEM_NOT_FOUND. */
export async function getWorkItem(id: string): Promise<WorkItem> {
  const { data } = await api.get<WorkItem>(`/api/v1/work/items/${id}/`);
  return data;
}

/**
 * Task tree for a work item — a single prefetched, sequence-ordered list
 * (parent_task links the hierarchy). Returned unpaginated per the contract.
 */
export async function getTaskTree(workId: string): Promise<WorkTask[]> {
  const { data } = await api.get<WorkTask[]>(
    `/api/v1/work/items/${workId}/tasks/`,
  );
  return data;
}

/** Activity timeline (paginated, visibility-filtered at the query layer). */
export async function listActivities(
  workId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<WorkActivityEntry>> {
  const { data } = await api.get<Paginated<WorkActivityEntry>>(
    `/api/v1/work/items/${workId}/activities/`,
    { params },
  );
  return toPage(data);
}

/** Evidence submitted against a work item (paginated, visibility-filtered). */
export async function listEvidence(
  workId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<WorkEvidence>> {
  const { data } = await api.get<Paginated<WorkEvidence>>(
    `/api/v1/work/items/${workId}/evidence/`,
    { params },
  );
  return toPage(data);
}

/** Review rounds for a work item (paginated, visibility-filtered). */
export async function listReviews(
  workId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<WorkReviewRound>> {
  const { data } = await api.get<Paginated<WorkReviewRound>>(
    `/api/v1/work/items/${workId}/reviews/`,
    { params },
  );
  return toPage(data);
}

/** Read-only dry run of the hierarchy resolver for a work item. */
export async function getHierarchyPreview(
  id: string,
): Promise<HierarchyPreview> {
  const { data } = await api.get<HierarchyPreview>(
    `/api/v1/work/items/${id}/hierarchy-preview/`,
  );
  return data;
}

/* ── Personal "my work" reads (the only cross-case list endpoints) ───────── */

/**
 * The `/my/*` endpoints return a bare list or a paginated `{ data, meta }`
 * (the api-client unwraps the envelope either way). Normalize to an array.
 */
function unwrapList<T>(raw: T[] | { data: T[] }): T[] {
  return Array.isArray(raw) ? raw : (raw?.data ?? []);
}

/** The actor's own active work items — the aggregation root for cross-case views. */
export async function listMyActiveWork(): Promise<WorkItem[]> {
  const { data } = await api.get<WorkItem[] | { data: WorkItem[] }>(
    "/api/v1/work/my/active/",
  );
  return unwrapList(data);
}

export async function listMyPendingAssignments(): Promise<WorkAssignment[]> {
  const { data } = await api.get<WorkAssignment[] | { data: WorkAssignment[] }>(
    "/api/v1/work/my/pending-assignments/",
  );
  return unwrapList(data);
}

export async function listMyPendingReviews(): Promise<WorkReviewRound[]> {
  const { data } = await api.get<
    WorkReviewRound[] | { data: WorkReviewRound[] }
  >("/api/v1/work/my/pending-reviews/");
  return unwrapList(data);
}

/**
 * Attachments on a work item — the provenance ledger, visibility-filtered at
 * the query layer. Each row carries a snapshot of the document's checksum,
 * MIME and size **frozen at association time**; it never refreshes, so a
 * withdrawn or detached document still shows what was attached.
 *
 * The row says nothing about whether the bytes can be fetched — that lives on
 * the document in `documents`. Read it there and branch on `fileAvailability`.
 */
export async function listAttachments(
  workId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<WorkAttachment>> {
  const { data } = await api.get<Paginated<WorkAttachment>>(
    `/api/v1/work/items/${workId}/attachments/`,
    { params },
  );
  return toPage(data);
}

/**
 * Fetch an attachment's bytes. Returns a `Blob` — this endpoint returns raw
 * bytes, not the JSON envelope.
 *
 * **Two authorities, both required:** `work.attachment.download` here, and the
 * `documents` module's own check on the file. A `403` after a successful
 * attachment-list read is designed behaviour, not a bug — work access does not
 * imply document access.
 *
 * A `409 WORK_DOCUMENT_NOT_RETRIEVABLE` means the file is still awaiting a
 * malware verdict. That is a state, not an error: there is no retry that helps
 * and no signal when it clears — poll the document in `documents`.
 */
export async function downloadAttachment(attachmentId: string): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `/api/v1/work/attachments/${attachmentId}/download/`,
      { responseType: "blob" },
    );
    return data;
  } catch (error) {
    // Without this the 409's code arrives as an unparsed Blob and
    // `isWorkDocumentPending` misses, turning "awaiting security scan" into a
    // generic failure with a retry button that cannot help.
    throw await rehydrateBlobError(error);
  }
}
