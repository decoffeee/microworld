"use client";

import { useAppMutation } from "@peppermint/admin";
import { notifications } from "@peppermint/ui";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { fieldMessages } from "@/lib/types";

import * as api from "./campaigns.api";
import {
  campaignsErrorCode,
  campaignsErrorDetails,
  campaignsRefusalFor,
} from "./campaigns.constants";
import { campaignItemKeys, campaignKeys } from "./campaigns.keys";
import { isOverlapRefusal, msUntilNextBoundary } from "./campaigns.utils";

/**
 * The module's data layer — queries, plus **click-triggered mutations only**.
 *
 * Every `FormWrapper`-submitted write (create, Details, add deal, edit price)
 * calls `campaigns.api.ts` directly inside `finalSubmitFn`, notifies once by
 * hand and invalidates through `useInvalidateCampaign`: `finalSubmitFn` already
 * owns the failure notification, so an always-notifying `useAppMutation` inside
 * it would show the error twice (`contained-multi-page.md` Step 7).
 */

/**
 * The campaign on screen — and the one query here that must not go stale.
 *
 * `state` follows the **server clock**; no write moves a campaign from
 * scheduled to live or live to ended (`promotions.md` §Freshness). So it
 * refetches on window focus, and again at the campaign's next start or end
 * boundary (`msUntilNextBoundary`) — a schedule for the *refetch*, never a
 * client-side guess at the state.
 *
 * `NOT_FOUND` is an answer, not a hiccup: no retry, and the page says "deleted
 * meanwhile".
 */
export function useCampaign(id: string) {
  return useQuery({
    queryKey: campaignKeys.detail(id),
    queryFn: () => api.getCampaign(id),
    refetchOnWindowFocus: true,
    refetchInterval: (query) => msUntilNextBoundary(query.state.data),
    retry: (failureCount, error) =>
      campaignsErrorCode(error) !== "NOT_FOUND" && failureCount < 2,
  });
}

/** One page of a campaign's deals. The previous page stays up while the next loads. */
export function useCampaignItems(campaignId: string, page: number) {
  return useQuery({
    queryKey: campaignItemKeys.list({ campaignId, page }),
    queryFn: () => api.listCampaignItems(campaignId, { page }),
    placeholderData: keepPreviousData,
  });
}

/**
 * What an item write refreshes: the deals list, the campaign (`item_count`) and
 * the campaigns list (same count). Returned as a function so a form's
 * `finalSubmitFn` can await it.
 */
export function useInvalidateCampaign(campaignId: string) {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: campaignItemKeys.lists() }),
      queryClient.invalidateQueries({
        queryKey: campaignKeys.detail(campaignId),
      }),
      queryClient.invalidateQueries({ queryKey: campaignKeys.lists() }),
    ]);
  };
}

/**
 * The detail's Publish / Unpublish. `true` publishes.
 *
 * Not `useAppMutation`: an overlap refusal is a **dialog** listing the
 * server's sentences, raised by the page from the rejected `mutateAsync`; a
 * notification on top of it would say the same thing twice. Every other
 * failure notifies here, so nothing is swallowed.
 */
export function useSetPublished(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (publish: boolean) =>
      api.updateCampaign(id, { is_published: publish }),
    onSuccess: async (_campaign, publish) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: campaignKeys.detail(id) }),
        queryClient.invalidateQueries({ queryKey: campaignKeys.lists() }),
      ]);
      notifications.show({
        color: "ink",
        title: publish ? "Published" : "Unpublished",
        message: publish
          ? "Deals go live at the start time."
          : "Every variant is back at its regular price.",
      });
    },
    onError: (error) => {
      if (isOverlapRefusal(error)) return;
      notifications.show({
        color: "red",
        title: "Couldn't change publishing",
        message: campaignsRefusalFor(error),
      });
    },
  });
}

/** Delete — the list row menu and the detail header. Never-published only. */
export function useDeleteCampaign() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeCampaign(id),
    successMessage: "Campaign deleted.",
    errorMessage: campaignsRefusalFor,
    invalidateKeys: [campaignKeys.lists()],
  });
}

/** Remove one deal. Ends that variant's deal at once on a live campaign. */
export function useRemoveCampaignItem(campaignId: string) {
  return useAppMutation({
    mutationFn: (itemId: string) => api.removeCampaignItem(campaignId, itemId),
    successMessage: "Deal removed.",
    errorMessage: campaignsRefusalFor,
    invalidateKeys: [
      campaignItemKeys.lists(),
      campaignKeys.detail(campaignId),
      campaignKeys.lists(),
    ],
  });
}

/** A refused banner names the file's problem; anything else, the usual sentence. */
function imageRefusalFor(error: unknown): string {
  return (
    fieldMessages(campaignsErrorDetails(error), "image")?.join(" ") ??
    campaignsRefusalFor(error)
  );
}

/** The banner — its own PATCH, one file, saved on choose (the blog-cover pattern). */
export function useUploadCampaignImage(id: string) {
  return useAppMutation({
    mutationFn: (file: File) => api.uploadCampaignImage(id, file),
    successMessage: "Banner saved.",
    errorMessage: imageRefusalFor,
    invalidateKeys: [campaignKeys.detail(id), campaignKeys.lists()],
  });
}

export function useRemoveCampaignImage(id: string) {
  return useAppMutation({
    mutationFn: () => api.removeCampaignImage(id),
    successMessage: "Banner removed.",
    errorMessage: imageRefusalFor,
    invalidateKeys: [campaignKeys.detail(id), campaignKeys.lists()],
  });
}
