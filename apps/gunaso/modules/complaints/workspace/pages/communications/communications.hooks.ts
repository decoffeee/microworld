"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  activateNote,
  archiveResponse,
  composeResponse,
  correctResponse,
  fetchFeedback,
  fetchNotes,
  fetchResponses,
  fetchSupplements,
  markResponseReady,
  publishResponse,
  returnResponseToDraft,
  writeNote,
} from "./communications.api";
import type {
  NoteFormValues,
  ResponseFormValues,
} from "./communications.types";

/**
 * Array-form keys per feed. Four separate roots, not one shared
 * `communications` root split by a second array segment — a note mutation
 * must never accidentally invalidate the response list, and vice versa.
 */
export const noteKeys = createQueryKeys("communication-notes");
export const responseKeys = createQueryKeys("communication-responses");
export const supplementKeys = createQueryKeys("communication-supplements");
export const feedbackKeys = createQueryKeys("communication-feedback");

// ── Internal notes ──────────────────────────────────────────────────────

export function useNotes(complaintId: string) {
  return useQuery({
    queryKey: noteKeys.list({ complaintId }),
    queryFn: () => fetchNotes(complaintId),
  });
}

export function useWriteNote(complaintId: string) {
  return useAppMutation({
    mutationFn: (values: NoteFormValues) => writeNote(complaintId, values),
    successMessage: "Note saved.",
    invalidateKeys: [noteKeys.lists()],
  });
}

export function useActivateNote(complaintId: string) {
  return useAppMutation({
    mutationFn: (noteId: string) => activateNote(complaintId, noteId),
    successMessage: "Note is now active.",
    invalidateKeys: [noteKeys.lists()],
  });
}

// ── Public responses ─────────────────────────────────────────────────────

export function useResponses(complaintId: string) {
  return useQuery({
    queryKey: responseKeys.list({ complaintId }),
    queryFn: () => fetchResponses(complaintId),
  });
}

export function useComposeResponse(complaintId: string) {
  return useAppMutation({
    mutationFn: (values: ResponseFormValues) =>
      composeResponse(complaintId, values),
    successMessage:
      "Response drafted. It is not visible to the complainant yet.",
    invalidateKeys: [responseKeys.lists()],
  });
}

export function useMarkResponseReady(complaintId: string) {
  return useAppMutation({
    mutationFn: (responseId: string) =>
      markResponseReady(complaintId, responseId),
    successMessage: "Marked ready to publish.",
    invalidateKeys: [responseKeys.lists()],
  });
}

export function usePublishResponse(complaintId: string) {
  return useAppMutation({
    mutationFn: (responseId: string) =>
      publishResponse(complaintId, responseId),
    // Deliberately does not say "sent" or "notified" — publishing sends no
    // message to anyone.
    successMessage:
      "Published. No message was sent — nothing here notifies the complainant.",
    invalidateKeys: [responseKeys.lists()],
  });
}

export function useReturnResponseToDraft(complaintId: string) {
  return useAppMutation({
    mutationFn: (responseId: string) =>
      returnResponseToDraft(complaintId, responseId),
    successMessage: "Returned to draft.",
    invalidateKeys: [responseKeys.lists()],
  });
}

export function useCorrectResponse(complaintId: string) {
  return useAppMutation({
    mutationFn: ({
      responseId,
      values,
    }: {
      responseId: string;
      values: ResponseFormValues;
    }) => correctResponse(complaintId, responseId, values),
    successMessage: "Wording corrected.",
    invalidateKeys: [responseKeys.lists()],
  });
}

export function useArchiveResponse(complaintId: string) {
  return useAppMutation({
    mutationFn: (responseId: string) =>
      archiveResponse(complaintId, responseId),
    successMessage: "Response archived.",
    invalidateKeys: [responseKeys.lists()],
  });
}

// ── Supplements ──────────────────────────────────────────────────────────

export function useSupplements(complaintId: string) {
  return useQuery({
    queryKey: supplementKeys.list({ complaintId }),
    queryFn: () => fetchSupplements(complaintId),
  });
}

// ── Feedback ─────────────────────────────────────────────────────────────

export function useFeedback(complaintId: string) {
  return useQuery({
    queryKey: feedbackKeys.detail(complaintId),
    queryFn: () => fetchFeedback(complaintId),
  });
}
