"use client";

/**
 * Documents mutation hooks — same shape as `lib/work/mutations.ts`.
 *
 * One rule runs through every hook here: **never seed the cache from a mutation
 * response.** `withdraw`, `assign-retention` and `dispose` all return
 * `current_version: null` regardless of the document's real state, because
 * those views don't put the version in the serializer context. Writing that
 * into the cache would blank the version panel and make a healthy file look
 * like it has no bytes. Every hook invalidates and lets the detail refetch.
 */

import {
  notifications,
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@peppermint/ui";

import {
  assignRetentionPolicy,
  createRetentionPolicy,
  disposeDocument,
  placeLegalHold,
  releaseLegalHold,
  revokeVersionRelease,
  withdrawDocument,
} from "./commands";
import { getDocumentsErrorMessage } from "./errors";
import { documentKeys } from "./queryKeys";
import { uploadDocument, type UploadOptions } from "./upload";

/** One upload: the file and metadata, plus that attempt's own progress/abort. */
export interface UploadVariables extends UploadOptions {
  payload: DocumentUploadPayload;
}
import type {
  DocumentReasonPayload,
  DocumentUploadPayload,
  LegalHoldCreatePayload,
  RetentionPolicyCreatePayload,
} from "./types";

interface DocumentsMutationOptions<TData, TVars> {
  mutationFn: (vars: TVars) => Promise<TData>;
  successMessage: string;
  invalidateKeys: QueryKey[];
  notifyError?: boolean;
}

function useDocumentsMutation<TData, TVars>(
  options: DocumentsMutationOptions<TData, TVars>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: options.mutationFn,
    onSuccess: () => {
      options.invalidateKeys.forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
      notifications.show({ message: options.successMessage, color: "green" });
    },
    onError: (error: unknown) => {
      if (options.notifyError === false) return;
      // A cancelled upload is something the user did on purpose. Axios rejects
      // with `CanceledError`, which carries no response envelope, so without
      // this it becomes "Something went wrong. Please try again." for closing a
      // modal.
      if ((error as { code?: string })?.code === "ERR_CANCELED") return;
      notifications.show({
        message: getDocumentsErrorMessage(error),
        color: "red",
      });
    },
  });
}

/**
 * Keys touched by any write to one document. The whole `documents()` subtree
 * goes because a lifecycle change moves the row in and out of default list
 * results, and lists are keyed by their filter params.
 */
function documentWriteKeys(documentId: string): QueryKey[] {
  return [documentKeys.document(documentId), documentKeys.documents()];
}

/* ------------------------------------------------------------------------ */
/* Upload                                                                    */
/* ------------------------------------------------------------------------ */

/**
 * Upload a file and create a document.
 *
 * The success toast deliberately says "uploaded" rather than "ready": for
 * anything but an image the bytes are quarantined pending a scan, and the
 * caller should read `current_version.is_retrievable` off the returned
 * document (via `fileAvailability`) to decide what to show next.
 */
export function useUploadDocument(
  organizationId: string,
  options?: { notifyError?: boolean },
) {
  return useDocumentsMutation({
    // Per-upload options, NOT captured from the hook. An `AbortSignal` is
    // one-shot: a signal closed over at hook level stays aborted forever, so
    // cancelling one upload would make every later one reject before a byte
    // left the browser. The caller passes a fresh controller — and its progress
    // handler — with each `mutate`.
    mutationFn: ({ payload, ...upload }: UploadVariables) =>
      uploadDocument(organizationId, payload, upload),
    successMessage: "File uploaded",
    invalidateKeys: [documentKeys.documents()],
    notifyError: options?.notifyError,
  });
}

/* ------------------------------------------------------------------------ */
/* Lifecycle                                                                 */
/* ------------------------------------------------------------------------ */

/** One-way. Confirm before calling, and say that it cannot be reversed. */
export function useWithdrawDocument(documentId: string) {
  return useDocumentsMutation({
    mutationFn: (payload: DocumentReasonPayload) =>
      withdrawDocument(documentId, payload),
    successMessage: "Document withdrawn",
    invalidateKeys: documentWriteKeys(documentId),
  });
}

/**
 * Irreversible. The confirmation must state that the record is destroyed under
 * its schedule — and must not claim the bytes are gone, which this API cannot
 * guarantee.
 */
export function useDisposeDocument(documentId: string, organizationId: string) {
  return useDocumentsMutation({
    mutationFn: (payload: DocumentReasonPayload) =>
      disposeDocument(documentId, payload),
    successMessage: "Document disposed",
    invalidateKeys: [
      ...documentWriteKeys(documentId),
      documentKeys.disposalCandidates(organizationId),
    ],
  });
}

/* ------------------------------------------------------------------------ */
/* Retention                                                                 */
/* ------------------------------------------------------------------------ */

export function useCreateRetentionPolicy(organizationId: string) {
  return useDocumentsMutation({
    mutationFn: (payload: RetentionPolicyCreatePayload) =>
      createRetentionPolicy(organizationId, payload),
    successMessage: "Retention schedule created",
    invalidateKeys: [documentKeys.retentionPolicies()],
  });
}

/**
 * Assigning a schedule can make a document newly eligible for disposal, so the
 * candidates queue is invalidated alongside the document itself.
 */
export function useAssignRetentionPolicy(
  documentId: string,
  organizationId: string,
) {
  return useDocumentsMutation({
    mutationFn: (retentionPolicyId: string) =>
      assignRetentionPolicy(documentId, retentionPolicyId),
    successMessage: "Retention schedule assigned",
    invalidateKeys: [
      ...documentWriteKeys(documentId),
      documentKeys.disposalCandidates(organizationId),
    ],
  });
}

/* ------------------------------------------------------------------------ */
/* Legal holds                                                               */
/* ------------------------------------------------------------------------ */

/**
 * Both hold keys are invalidated — open-only and all — because a placement or
 * release changes membership of both lists, and the open count is what gates
 * the disposal control.
 */
function holdKeys(documentId: string, organizationId: string): QueryKey[] {
  return [
    documentKeys.holds(documentId, true),
    documentKeys.holds(documentId, false),
    documentKeys.document(documentId),
    documentKeys.disposalCandidates(organizationId),
  ];
}

export function usePlaceLegalHold(documentId: string, organizationId: string) {
  return useDocumentsMutation({
    mutationFn: (payload: LegalHoldCreatePayload) =>
      placeLegalHold(documentId, payload),
    successMessage: "Hold placed",
    invalidateKeys: holdKeys(documentId, organizationId),
  });
}

/**
 * Releasing one hold does not free the document if others are open — the
 * success copy says "released", never "the document can now be disposed of".
 */
export function useReleaseLegalHold(
  documentId: string,
  organizationId: string,
) {
  return useDocumentsMutation({
    mutationFn: (vars: { holdId: string; payload: DocumentReasonPayload }) =>
      releaseLegalHold(vars.holdId, vars.payload),
    successMessage: "Hold released",
    invalidateKeys: holdKeys(documentId, organizationId),
  });
}

/* ------------------------------------------------------------------------ */
/* Scan regressions                                                          */
/* ------------------------------------------------------------------------ */

/**
 * Records that a flagged version should stay unavailable. It does not stop the
 * bytes being served — that happened automatically when the regression was
 * recorded. The copy says "recorded", not "blocked", to avoid describing the
 * system backwards.
 */
export function useRevokeVersionRelease(documentId: string) {
  return useDocumentsMutation({
    mutationFn: (vars: { versionId: string; payload: DocumentReasonPayload }) =>
      revokeVersionRelease(vars.versionId, vars.payload),
    successMessage: "Decision recorded",
    invalidateKeys: [
      documentKeys.versions(documentId),
      documentKeys.document(documentId),
    ],
  });
}
