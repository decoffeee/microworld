/**
 * Documents read fetchers. Endpoints → typed calls, nothing else.
 *
 * Two rules hold across this file:
 *
 * 1. **`organization_id` goes in the query string, always.** The view reads it
 *    from query params only and never from a body (`documents/views.py:135`),
 *    so it is a required argument here rather than an optional one.
 * 2. **Booleans must be the literal string `"true"`.** This module parses them
 *    with an exact comparison — `"1"` and `"yes"` silently mean false. Every
 *    boolean goes out through `boolParam`.
 */

import api from "@/lib/api";
import { rehydrateBlobError } from "@/lib/blobError";
// Leaf import, not the barrel: `@/lib/work` re-exports `directory.ts`, which
// pulls @peppermint/ui — and with it the whole icon set — into every consumer of
// this data layer.
import { toPage } from "@/lib/work/mappers";
import type {
  DocumentAccessEvent,
  DocumentDetail,
  DocumentListParams,
  DocumentSummary,
  DocumentVersion,
  LegalHold,
  OrganizationScopedParams,
  Page,
  Paginated,
  RetentionPolicy,
  RetentionPolicyListParams,
  ScanFinding,
  ScanFindingListParams,
} from "./types";

const BASE = "/api/v1/documents";

/**
 * The backend compares against the literal `"true"`, so anything else — `"1"`,
 * `"yes"`, `"True"` — reads as false. Omit the param entirely when false so a
 * default-off filter never sends noise.
 */
function boolParam(value: boolean | undefined): "true" | undefined {
  return value ? "true" : undefined;
}

/* ------------------------------------------------------------------------ */
/* Documents                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * List documents in an organization.
 *
 * An empty result usually means the Stage-2 visibility filter excluded
 * everything, not that the organization has no documents: `confidential` and
 * `restricted` documents are visible only to their owner and to superusers.
 * The empty state should say that rather than "nothing has been uploaded".
 *
 * A non-blank `q` takes over — `classification` and `include_withdrawn` are
 * ignored while searching.
 */
export async function listDocuments(
  params: DocumentListParams,
): Promise<Page<DocumentSummary>> {
  const { data } = await api.get<Paginated<DocumentSummary>>(`${BASE}/`, {
    params: {
      ...params,
      include_withdrawn: boolParam(params.include_withdrawn),
    },
  });
  return toPage(data);
}

/**
 * Read one document. Metadata reads are **not** written to the access trail —
 * only byte retrieval is.
 *
 * A disposed document is still returned here even though its bytes are gone,
 * so a records screen can inspect what was destroyed.
 */
export async function getDocument(documentId: string): Promise<DocumentDetail> {
  const { data } = await api.get<DocumentDetail>(`${BASE}/${documentId}/`);
  return data;
}

export async function listDocumentVersions(
  documentId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<DocumentVersion>> {
  const { data } = await api.get<Paginated<DocumentVersion>>(
    `${BASE}/${documentId}/versions/`,
    { params },
  );
  return toPage(data);
}

/**
 * The retrieval trail, including refusals. Reading it does **not** append to
 * it. Rows record authorization and stream start, not confirmed delivery.
 */
export async function listAccessEvents(
  documentId: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<DocumentAccessEvent>> {
  const { data } = await api.get<Paginated<DocumentAccessEvent>>(
    `${BASE}/${documentId}/access-events/`,
    { params },
  );
  return toPage(data);
}

/* ------------------------------------------------------------------------ */
/* Downloads                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Fetch a document's current bytes. Returns a `Blob` — these endpoints return
 * raw bytes rather than the JSON envelope, and are always
 * `Content-Disposition: attachment` (inline preview is deliberately not
 * offered, so a viewer plugin cannot execute an uploaded file in the app's
 * origin).
 *
 * Check `is_retrievable` before calling: a quarantined file answers `409
 * DOCUMENTS_VERSION_NOT_RELEASED`, which is a state rather than an error.
 * Requires `documents.document.download`, which is distinct from the read
 * permission — a `403` here after a successful read is by design.
 */
export async function downloadDocument(documentId: string): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(`${BASE}/${documentId}/download/`, {
      responseType: "blob",
    });
    return data;
  } catch (error) {
    throw await rehydrateBlobError(error);
  }
}

/** Bytes of one specific version, for the version-history panel. */
export async function downloadDocumentVersion(
  documentId: string,
  versionId: string,
): Promise<Blob> {
  try {
    const { data } = await api.get<Blob>(
      `${BASE}/${documentId}/versions/${versionId}/download/`,
      { responseType: "blob" },
    );
    return data;
  } catch (error) {
    throw await rehydrateBlobError(error);
  }
}

/* ------------------------------------------------------------------------ */
/* Records management                                                        */
/* ------------------------------------------------------------------------ */

export async function listRetentionPolicies(
  params: RetentionPolicyListParams,
): Promise<Page<RetentionPolicy>> {
  const { data } = await api.get<Paginated<RetentionPolicy>>(
    `${BASE}/retention-policies/`,
    {
      params: {
        ...params,
        include_inactive: boolParam(params.include_inactive),
      },
    },
  );
  return toPage(data);
}

/**
 * Holds on a document. **Always pass `openOnly` when deciding whether disposal
 * is possible** — a document can carry several concurrent holds, and the most
 * recent one being released says nothing about the others.
 */
export async function listLegalHolds(
  documentId: string,
  params?: { open_only?: boolean; page?: number; page_size?: number },
): Promise<Page<LegalHold>> {
  const { data } = await api.get<Paginated<LegalHold>>(
    `${BASE}/${documentId}/holds/`,
    {
      params: {
        page: params?.page,
        page_size: params?.page_size,
        open_only: boolParam(params?.open_only),
      },
    },
  );
  return toPage(data);
}

/**
 * Documents whose retention has elapsed and which no open hold protects.
 *
 * Held and already-disposed documents are excluded rather than flagged, and
 * the queue is a snapshot — holds placed since it loaded are not reflected, so
 * a dispose can still refuse with `UNDER_LEGAL_HOLD`.
 *
 * Checks `documents.document.dispose`, not the `list_disposal_candidates` key
 * the backend docs name — that constant does not exist.
 */
export async function listDisposalCandidates(
  params: OrganizationScopedParams,
): Promise<Page<DocumentSummary>> {
  const { data } = await api.get<Paginated<DocumentSummary>>(
    `${BASE}/disposal-candidates/`,
    { params },
  );
  return toPage(data);
}

/**
 * Scan findings. `regressions_only` narrows to content that was clean when
 * released and has since been flagged.
 *
 * Nothing notifies anyone of a regression — this endpoint is the only way to
 * learn about one, so the screen behind it needs to be somewhere people
 * actually look.
 */
export async function listScanFindings(
  params: ScanFindingListParams,
): Promise<Page<ScanFinding>> {
  const { data } = await api.get<Paginated<ScanFinding>>(
    `${BASE}/scan-findings/`,
    {
      params: {
        ...params,
        regressions_only: boolParam(params.regressions_only),
      },
    },
  );
  return toPage(data);
}
