"use client";

import { useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { FormShell, FormWrapper } from "@peppermint/admin";
import { Box, Stack } from "@peppermint/ui";

import { BLOG_BASE_PATH } from "../../blog.constants";
import { openDeleteConfirm, openUnpublishConfirm } from "../../blog.dialogs";
import { useDeleteBlogPost, useSetBlogPublished } from "../../blog.hooks";
import { blogFormSchema } from "../../blog.schema";
import type {
  BlogAdmin,
  BlogFormHandle,
  BlogFormValues,
} from "../../blog.types";
import { EMPTY_BLOG_FORM, toBlogFormValues } from "../../blog.utils";
import { BlogCover } from "../blog-cover";
import { BlogFormFields } from "../blog-form-fields";
import { BlogStateBar } from "../blog-state-bar";
import { useBlogSubmit } from "./BlogEditor.hooks";
import type { BlogEditorProps } from "./BlogEditor.types";

/** What the form was last initialised from, and how many saves have rebuilt it. */
interface Baseline {
  post: BlogAdmin | undefined;
  saves: number;
}

/**
 * The one editor page, `/new` and `/[id]`: `FormWrapper` + `FormShell`.
 *
 * ## Why the form is rebuilt after every save
 *
 * `FormWrapper` reads `initial` once, and the dirty check compares against it.
 * After a save the server's copy is the truth — it trims and normalises text —
 * so the form is remounted from the **PATCH response**, which makes "unsaved
 * changes" mean "differs from what is stored". It is keyed on the save count,
 * not on `updated_at`: Publish and the cover also move `updated_at`, and a
 * remount there would throw away what is being typed.
 *
 * `post` (live, from the query) drives the state bar, the cover and the slug
 * warning; `baseline` (from the last save) drives the form.
 */
export function BlogEditor({ post }: BlogEditorProps) {
  const router = useRouter();
  const formRef = useRef<BlogFormHandle | null>(null);
  const [baseline, setBaseline] = useState<Baseline>({ post, saves: 0 });

  const setPublished = useSetBlogPublished();
  const deletePost = useDeleteBlogPost();

  const submit = useBlogSubmit({
    baseline: baseline.post,
    formRef,
    onSaved: (saved) =>
      setBaseline((current) => ({ post: saved, saves: current.saves + 1 })),
  });

  const handleDelete = (target: BlogAdmin) =>
    openDeleteConfirm({
      isPublished: target.is_published,
      onConfirm: () =>
        deletePost.mutate(target.id, {
          onSuccess: () => router.push(BLOG_BASE_PATH),
        }),
    });

  const initial = baseline.post
    ? toBlogFormValues(baseline.post)
    : EMPTY_BLOG_FORM;

  return (
    // FormShell's fixed header / scrolling body / fixed footer needs a bounded
    // flex column (`FormShell.md`).
    <Box
      style={{
        display: "flex",
        flex: 1,
        flexDirection: "column",
        minHeight: 0,
      }}
    >
      <FormWrapper<BlogFormValues>
        key={`${baseline.post?.id ?? "new"}:${baseline.saves}`}
        hasDirtCheck
        finalSubmitFn={submit}
        initial={initial}
        validation={[blogFormSchema]}
      >
        <FormShell
          description={
            post
              ? `/blog/${post.slug}`
              : "Saved as a draft. Add a cover and publish after the first save."
          }
          submitLabel={post ? "Save" : "Create draft"}
          title={post ? post.title : "New post"}
          onBack={() => router.push(BLOG_BASE_PATH)}
          onCancel={() => router.push(BLOG_BASE_PATH)}
        >
          <Stack gap="xl">
            {post ? (
              <BlogStateBar
                onDelete={() => handleDelete(post)}
                onPublish={() =>
                  setPublished.mutate({ id: post.id, is_published: true })
                }
                onUnpublish={() =>
                  openUnpublishConfirm(() =>
                    setPublished.mutate({ id: post.id, is_published: false }),
                  )
                }
                pending={setPublished.isPending}
                post={post}
              />
            ) : null}
            <BlogFormFields
              formRef={formRef}
              published={post?.is_published}
              savedSlug={baseline.post?.slug}
            />
            <BlogCover post={post} />
          </Stack>
        </FormShell>
      </FormWrapper>
    </Box>
  );
}
