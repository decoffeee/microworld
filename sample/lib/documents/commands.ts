/**
 * Documents write commands — one typed function per mutating endpoint. Hooks
 * live in `./mutations`; the upload sits in `./upload` because it needs
 * multipart and progress handling the rest of these don't.
 *
 * Three of these are one-way doors with no reversing endpoint — `withdraw`,
 * `dispose` and `revokeRelease`. Each takes a mandatory reason precisely
 * because it cannot be undone, and the confirmation must say so.
 */

import api from "@/lib/api";
import type {
  DocumentDetail,
  DocumentReasonPayload,
  DocumentVersion,
  LegalHold,
  LegalHoldCreatePayload,
  RetentionPolicy,
  RetentionPolicyCreatePayload,
} from "./types";

const BASE = "/api/v1/documents";

/* ------------------------------------------------------------------------ */
/* Lifecycle                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Take a document out of circulation. **One-way — there is no un-withdraw.**
 * It stops serving bytes and accepting versions immediately and drops out of
 * default list results; the metadata, versions and access trail all survive.
 *
 * The response's `current_version` is `null` regardless of the document's real
 * state — invalidate and refetch rather than caching what comes back.
 */
export async function withdrawDocument(
  documentId: string,
  payload: DocumentReasonPayload,
): Promise<DocumentDetail> {
  const { data } = await api.post<DocumentDetail>(
    `${BASE}/${documentId}/withdraw/`,
    payload,
  );
  return data;
}

/**
 * Destroy a record under its retention schedule. **Irreversible.**
 *
 * Requires all four: a schedule assigned, its due date passed, no open hold,
 * and not already disposed — each refuses with its own code so the UI can
 * explain which one failed.
 *
 * Disposal stops the document serving bytes; it does **not** erase them.
 * Because one file can back several documents, bytes are erased only when
 * every referencing document is disposed and no hold protects any of them, by
 * an operator-run command that is not reachable over HTTP. Never imply to a
 * user that "disposed" means "the bytes are gone".
 *
 * Same `current_version: null` caveat as `withdrawDocument`.
 */
export async function disposeDocument(
  documentId: string,
  payload: DocumentReasonPayload,
): Promise<DocumentDetail> {
  const { data } = await api.post<DocumentDetail>(
    `${BASE}/${documentId}/dispose/`,
    payload,
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Retention                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Define a retention schedule. Creating one applies it to nothing — assignment
 * is a separate action.
 *
 * There is no update or delete endpoint and `is_active` is not settable, so a
 * mistyped `retention_days` can only be corrected by defining a new policy and
 * reassigning every document on the old one. Worth saying in the form.
 */
export async function createRetentionPolicy(
  organizationId: string,
  payload: RetentionPolicyCreatePayload,
): Promise<RetentionPolicy> {
  const { data } = await api.post<RetentionPolicy>(
    `${BASE}/retention-policies/`,
    payload,
    { params: { organization_id: organizationId } },
  );
  return data;
}

/**
 * Put a document on a schedule. Computes and stores `retention_due_at`.
 *
 * A `null` due date afterwards is correct rather than a failure: a schedule
 * triggering on withdrawal has no due date while the document still
 * circulates. Reassigning to a different policy recomputes the date — the only
 * supported correction path.
 *
 * Same `current_version: null` caveat as `withdrawDocument`.
 */
export async function assignRetentionPolicy(
  documentId: string,
  retentionPolicyId: string,
): Promise<DocumentDetail> {
  const { data } = await api.post<DocumentDetail>(
    `${BASE}/${documentId}/retention/`,
    { retention_policy_id: retentionPolicyId },
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Legal holds                                                               */
/* ------------------------------------------------------------------------ */

/**
 * Stop a record being destroyed while a matter is open. Also blocks physical
 * erasure of bytes shared with any other document.
 */
export async function placeLegalHold(
  documentId: string,
  payload: LegalHoldCreatePayload,
): Promise<LegalHold> {
  const { data } = await api.post<LegalHold>(
    `${BASE}/${documentId}/holds/`,
    payload,
  );
  return data;
}

/**
 * Release one hold. Stamps the row; never deletes it.
 *
 * **A document can carry several concurrent holds, and releasing one does not
 * free it.** A UI that shows only the most recent hold will leave users
 * surprised that disposal still refuses — show the open count.
 */
export async function releaseLegalHold(
  holdId: string,
  payload: DocumentReasonPayload,
): Promise<LegalHold> {
  const { data } = await api.post<LegalHold>(
    `${BASE}/holds/${holdId}/release/`,
    payload,
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Scan regressions                                                          */
/* ------------------------------------------------------------------------ */

/**
 * Record the decision that a flagged version should stay unavailable.
 *
 * **This does not stop the bytes being served — that already happened.** The
 * moment a re-scan records a regression, `is_retrievable` goes false
 * automatically, before any human sees it, because handing out known-malicious
 * content while waiting for someone to notice would be indefensible. Revoking
 * the release records that the stop should stand.
 *
 * A screen presenting this as the action that protects users describes the
 * system backwards.
 */
export async function revokeVersionRelease(
  versionId: string,
  payload: DocumentReasonPayload,
): Promise<DocumentVersion> {
  const { data } = await api.post<DocumentVersion>(
    `${BASE}/versions/${versionId}/revoke-release/`,
    payload,
  );
  return data;
}
