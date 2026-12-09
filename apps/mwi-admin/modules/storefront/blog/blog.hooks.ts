"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "./blog.api";
import { blogErrorCode, blogFieldMessage } from "./blog.constants";
import { blogKeys } from "./blog.keys";

/**
 * Click-triggered data layer only.
 *
 * The editor's save is **not** here: it runs inside `FormWrapper`'s
 * `finalSubmitFn`, which already owns the failure message, so wrapping it in an
 * always-notifying `useAppMutation` would say everything twice
 * (`contained-multi-page.md` Step 7). See `BlogEditor.hooks.ts`.
 *
 * Every mutation here invalidates `blogKeys.all` — the list row and the
 * editor's detail both show what changed.
 */

export function useBlogPost(id: string) {
  return useQuery({
    queryKey: blogKeys.detail(id),
    queryFn: () => api.getBlogPost(id),
    // The editor's form is initialised once from this; never from a cached
    // copy of an earlier visit (`ModuleBlogEdit` waits for the fresh one).
    refetchOnMount: "always",
    // No background refetches: a failed one would swap the editor for an error
    // screen and lose what is being typed. Our own invalidations (publish,
    // cover, save) still refresh it.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // A deleted post is a 404 that will not heal on retry.
    retry: (failureCount, error) =>
      blogErrorCode(error) !== "NOT_FOUND" && failureCount < 2,
  });
}

/** The sentence for a failed click-triggered write. */
function blogRefusalFor(error: unknown): string {
  if (blogErrorCode(error) === "NOT_FOUND") {
    return "This post was deleted meanwhile.";
  }
  return blogFieldMessage(error, "cover_image") ?? getApiErrorMessage(error);
}

/** Publish / Unpublish — the list row menu and the editor's state bar. */
export function useSetBlogPublished() {
  return useAppMutation({
    mutationFn: (input: { id: string; is_published: boolean }) =>
      api.setBlogPublished(input.id, input.is_published),
    successMessage: (post) =>
      post.is_published ? "Post published." : "Post unpublished.",
    errorMessage: blogRefusalFor,
    invalidateKeys: [blogKeys.all],
  });
}

export function useDeleteBlogPost() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeBlogPost(id),
    successMessage: "Post deleted.",
    errorMessage: blogRefusalFor,
    invalidateKeys: [blogKeys.lists()],
  });
}

/** One file per request — the slot hands over a single `File`. */
export function useUploadBlogCover(id: string) {
  return useAppMutation({
    mutationFn: (file: File) => api.uploadBlogCover(id, file),
    successMessage: "Cover image saved.",
    errorMessage: blogRefusalFor,
    invalidateKeys: [blogKeys.all],
  });
}

export function useRemoveBlogCover(id: string) {
  return useAppMutation({
    mutationFn: () => api.removeBlogCover(id),
    successMessage: "Cover image removed.",
    errorMessage: blogRefusalFor,
    invalidateKeys: [blogKeys.all],
  });
}
