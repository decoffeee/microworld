"use client";

import { useRouter } from "next/navigation";

import { notifications } from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "../../blog.api";
import { BLOG_BASE_PATH } from "../../blog.constants";
import { confirmSlugChange } from "../../blog.dialogs";
import { blogKeys } from "../../blog.keys";
import type { BlogAdmin, BlogFormValues } from "../../blog.types";
import { applyBlogFieldErrors } from "../../blog.utils";
import type { BlogSubmit, UseBlogSubmitOptions } from "./BlogEditor.types";

const REFUSED_NOTE = "Fix the highlighted fields and save again.";
const SLUG_KEPT_NOTE = "Not saved — the address was left as it was.";

/**
 * `finalSubmitFn` for both routes. It calls `blog.api.ts` directly and notifies
 * once: `FormWrapper` already owns the failure message, so an always-notifying
 * `useAppMutation` here would double it.
 *
 * - **Create** → `POST`, then to `/storefront/blog/<id>`.
 * - **Edit** → `PATCH` the text fields; changing the slug of a **live** post
 *   asks first (no redirect exists). Liveness is read from the query cache, not
 *   a prop, because Publish can change it while this form stays mounted.
 * - A refusal lands on the field it names (slug taken, unsafe body, limits);
 *   anything else falls back to the server's sentence.
 */
export function useBlogSubmit({
  baseline,
  formRef,
  onSaved,
}: UseBlogSubmitOptions): BlogSubmit {
  const router = useRouter();
  const queryClient = useQueryClient();

  async function create(values: BlogFormValues) {
    const created = await api.createBlogPost(values);
    queryClient.setQueryData(blogKeys.detail(created.id), created);
    await queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
    notifications.show({
      color: "ink",
      title: "Draft created",
      message: `${created.title} is saved as a draft.`,
    });
    router.push(`${BLOG_BASE_PATH}/${created.id}`);
  }

  async function update(saved: BlogAdmin, values: BlogFormValues) {
    const updated = await api.updateBlogPost(saved.id, values);
    queryClient.setQueryData(blogKeys.detail(saved.id), updated);
    await queryClient.invalidateQueries({ queryKey: blogKeys.lists() });
    notifications.show({
      color: "ink",
      title: "Saved",
      message: "Post saved.",
    });
    onSaved(updated);
  }

  return async (values) => {
    try {
      if (!baseline) {
        await create(values);
        return { ok: true };
      }

      const live = queryClient.getQueryData<BlogAdmin>(
        blogKeys.detail(baseline.id),
      );
      if (live?.is_published && values.slug !== baseline.slug) {
        const confirmed = await confirmSlugChange({
          from: baseline.slug,
          to: values.slug,
        });
        if (!confirmed) return { ok: false, message: SLUG_KEPT_NOTE };
      }

      await update(baseline, values);
      return { ok: true };
    } catch (error) {
      const placed = applyBlogFieldErrors(error, formRef.current);
      return {
        ok: false,
        message: placed ? REFUSED_NOTE : getApiErrorMessage(error),
      };
    }
  };
}
