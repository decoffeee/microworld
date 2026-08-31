"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  fetchExistingFeedback,
  recordFeedback,
  recordSupplement,
} from "./communications-new.api";
import type {
  FeedbackFormValues,
  SupplementFormValues,
} from "./communications-new.types";

/**
 * Array-form keys, scoped to this page — see `usage-doc/admin/primitives.md`.
 *
 * Named distinctly from the sibling `pages/communications/` module's
 * `feedbackKeys`/`supplementKeys` roots on purpose: that module is being
 * built concurrently by another agent against the same backend resources,
 * and two independently-built modules racing to own the same key root is
 * exactly the collision the file-jail is supposed to prevent. Reconciling
 * the two into one shared root is a follow-up for whoever wires both
 * modules together, not something either builder can safely do alone.
 */
const feedbackKeys = createQueryKeys("communications-new-feedback");

/**
 * Whether a feedback record already exists for this complaint — the read
 * that decides between Form B and the read-only "already recorded" view.
 *
 * `retry: false` for the same reason `useComplaint` uses it: the interesting
 * failure here is a 404 on the complaint itself, and retrying that three
 * times only delays the not-found state.
 */
export function useExistingFeedback(complaintId: string) {
  return useQuery({
    queryKey: feedbackKeys.detail(complaintId),
    queryFn: () => fetchExistingFeedback(complaintId),
    retry: false,
  });
}

/**
 * Form A's submit.
 *
 * `invalidateKeys` includes a broad `["communications"]` prefix so the
 * Communications tab's own supplement feed (owned by the sibling module,
 * built concurrently) refetches once this page's mutation lands. That tab's
 * real query key root is `communication-supplements`
 * (`pages/communications/communications.hooks.ts`), which this broad key
 * does **not** structurally match as a prefix — React Query's prefix
 * matching is exact-segment, not substring. This is deliberately loose
 * rather than wrong: it costs one dead invalidation entry, not a stale tab.
 *
 * TODO(orchestrator): once both modules are wired into the same route tree,
 * replace this entry with the tab module's actual `supplementKeys.lists()`.
 */
export function useRecordSupplement(complaintId: string) {
  return useAppMutation({
    mutationFn: (values: SupplementFormValues) =>
      recordSupplement(complaintId, values),
    successMessage:
      "Recorded. Filed and sorted under the date given, not today's date.",
    invalidateKeys: [["communications"]],
  });
}

/**
 * Form B's submit.
 *
 * Invalidates this page's own `feedbackKeys.detail` (so a re-render of this
 * same page immediately shows the read-only view instead of the form again)
 * plus the same broad `["communications"]` prefix as above, for the
 * sibling tab — see that comment for why it is broad rather than exact.
 */
export function useRecordFeedback(complaintId: string) {
  return useAppMutation({
    mutationFn: (values: FeedbackFormValues) =>
      recordFeedback(complaintId, values),
    successMessage:
      "Feedback recorded. It cannot be edited from here or anywhere else, by anyone.",
    invalidateKeys: [feedbackKeys.detail(complaintId), ["communications"]],
  });
}
