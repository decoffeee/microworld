"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAppMutation } from "@peppermint/admin";

import { useMovePosition } from "@/lib/positions";

import { createFaq, listFaq, removeFaq, updateFaq } from "./faq.api";
import {
  FAQ_STOREFRONT_LAG,
  faqErrorCode,
  faqFieldErrors,
  faqRefusalFor,
} from "./faq.constants";
import { faqKeys } from "./faq.keys";
import { useFaqServerErrors } from "./faq.store";
import type { FaqAdmin, FaqFormValues } from "./faq.types";
import { toFaqPayload } from "./faq.utils";

/**
 * The FAQ's data layer.
 *
 * `ModalTableShell` owns the create / edit / bulk-delete mutations, their
 * notifications and the invalidation. What it does not own, and lives here:
 * the shared list read, the ↑/↓ move, publish / unpublish, a single-row delete,
 * and the two submit wrappers that hand a field-level refusal to the form.
 */

/**
 * The whole FAQ. Same key and function as the shell's own query, so the shell,
 * the order cells, the topic suggestions and the header count are one request.
 */
export function useFaqList() {
  return useQuery({ queryKey: faqKeys.lists(), queryFn: listFaq });
}

/** ↑/↓ — one swap of two `position`s, two sequential PATCHes. */
export function useFaqMove(rows: FaqAdmin[]) {
  return useMovePosition({
    rows,
    patchPosition: (id, position) => updateFaq(id, { position }),
    invalidateKeys: [faqKeys.lists()],
  });
}

/**
 * A failed write refreshes the list as well as saying so: a 404 means somebody
 * deleted the row meanwhile, and the stale row must go.
 */
function useReloadOnSettled() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: faqKeys.lists() });
  };
}

export function usePublishFaq() {
  const reload = useReloadOnSettled();
  return useAppMutation({
    mutationFn: (input: { id: string; is_published: boolean }) =>
      updateFaq(input.id, { is_published: input.is_published }),
    successMessage: (data) =>
      data.is_published
        ? `Published. ${FAQ_STOREFRONT_LAG}`
        : `Unpublished. ${FAQ_STOREFRONT_LAG}`,
    errorMessage: faqRefusalFor,
    onSettled: reload,
  });
}

export function useDeleteFaq() {
  const reload = useReloadOnSettled();
  return useAppMutation({
    mutationFn: (id: string) => removeFaq(id),
    successMessage: `Question deleted. ${FAQ_STOREFRONT_LAG}`,
    errorMessage: faqRefusalFor,
    onSettled: reload,
  });
}

// ─── The shell's create / edit functions ─────────────────────────────────────

/**
 * Runs a write and, if the server refuses it, parks the per-field messages for
 * the form before rethrowing — the shell still sees the failure and shows its
 * notification. A refusal that is not about a field leaves the fields alone.
 */
async function withFieldErrors<T>(write: () => Promise<T>): Promise<T> {
  const { clear, setErrors } = useFaqServerErrors.getState();
  clear();
  try {
    return await write();
  } catch (error) {
    const code = faqErrorCode(error);
    if (code === "VALIDATION_ERROR" || code === "CONTENT_FAQ_ANSWER_UNSAFE") {
      setErrors(faqFieldErrors(error));
    }
    throw error;
  }
}

export function createFaqFromForm(values: FaqFormValues): Promise<FaqAdmin> {
  return withFieldErrors(() => createFaq(toFaqPayload(values)));
}

export function updateFaqFromForm(
  id: string,
  values: FaqFormValues,
): Promise<FaqAdmin> {
  return withFieldErrors(() => updateFaq(id, toFaqPayload(values)));
}
