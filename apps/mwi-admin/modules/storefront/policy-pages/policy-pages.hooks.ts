"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import * as api from "./policy-pages.api";
import {
  STOREFRONT_DELAY_NOTE,
  policyPagesErrorCode,
  policyPagesRefusalFor,
} from "./policy-pages.constants";
import { policyPageKeys } from "./policy-pages.keys";

/**
 * The module's data layer — **click-triggered mutations only.**
 *
 * The editor's Save goes through `finalSubmitFn` and calls `policy-pages.api.ts`
 * directly: `finalSubmitFn` already owns the failure notification, and an
 * always-notifying `useAppMutation` inside it would show the error twice
 * (`contained-multi-page.md` Step 7).
 */

export function usePolicyPage(id: string) {
  return useQuery({
    queryKey: policyPageKeys.detail(id),
    queryFn: () => api.getPage(id),
    // A deleted page answers 404 for good — do not retry it into a long spinner.
    retry: (failureCount, error) =>
      policyPagesErrorCode(error) !== "NOT_FOUND" && failureCount < 2,
  });
}

/**
 * A mutation that 404s means someone deleted the page meanwhile — the sentence
 * says so, and the list is refreshed so the row disappears.
 */
function useRefreshOnGone() {
  const queryClient = useQueryClient();
  return (error: unknown) => {
    if (policyPagesErrorCode(error) === "NOT_FOUND") {
      void queryClient.invalidateQueries({ queryKey: policyPageKeys.lists() });
    }
  };
}

interface PublishInput {
  id: string;
  publish: boolean;
}

function publishMessage(_data: unknown, input: PublishInput): string {
  return input.publish
    ? `Page published. ${STOREFRONT_DELAY_NOTE}`
    : `Page unpublished. ${STOREFRONT_DELAY_NOTE}`;
}

/** The list row's Publish / Unpublish — id per call, since one menu serves every row. */
export function usePublishPageRow() {
  const refreshOnGone = useRefreshOnGone();
  return useAppMutation({
    mutationFn: (input: PublishInput) =>
      api.setPagePublished(input.id, input.publish),
    successMessage: publishMessage,
    errorMessage: policyPagesRefusalFor,
    invalidateKeys: [policyPageKeys.lists()],
    onError: refreshOnGone,
  });
}

/** The editor header's Publish / Unpublish. */
export function useSetPagePublished(id: string) {
  const refreshOnGone = useRefreshOnGone();
  return useAppMutation({
    mutationFn: (publish: boolean) => api.setPagePublished(id, publish),
    successMessage: (_data, publish) => publishMessage(_data, { id, publish }),
    errorMessage: policyPagesRefusalFor,
    invalidateKeys: [policyPageKeys.detail(id), policyPageKeys.lists()],
    onError: refreshOnGone,
  });
}

export function useDeletePage() {
  const refreshOnGone = useRefreshOnGone();
  return useAppMutation({
    mutationFn: (id: string) => api.removePage(id),
    successMessage: "Page deleted.",
    errorMessage: policyPagesRefusalFor,
    invalidateKeys: [policyPageKeys.lists()],
    onError: refreshOnGone,
  });
}
