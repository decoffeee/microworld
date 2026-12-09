"use client";

import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";

import { blogErrorCode } from "../../blog.constants";
import { useBlogPost } from "../../blog.hooks";
import { BlogEditor } from "../../components/blog-editor";
import {
  BlogEditFailure,
  BlogEditLoading,
  BlogEditNotFound,
} from "../../components/blog-edit-states";

/**
 * `/storefront/blog/[id]` — the same editor as `/new`, over a saved post.
 *
 * The editor mounts only once the **fresh** post has arrived
 * (`isFetchedAfterMount`): its form reads the post once, so a cached copy from
 * an earlier visit must never seed it. `key={post.id}` rebuilds it for a
 * different post.
 */
export function ModuleBlogEdit() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const {
    data: post,
    error,
    isError,
    isFetchedAfterMount,
    refetch,
  } = useBlogPost(id);

  const body = (() => {
    if (isError) {
      return blogErrorCode(error) === "NOT_FOUND" ? (
        <BlogEditNotFound />
      ) : (
        <BlogEditFailure
          message={getApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
    }
    if (post && isFetchedAfterMount) {
      return <BlogEditor key={post.id} post={post} />;
    }
    return <BlogEditLoading />;
  })();

  return (
    <ModuleErrorBoundary moduleName="Blog post" resetKeys={[id]}>
      <VisuallyHidden component="h1">
        {post?.title ?? "Blog post"}
      </VisuallyHidden>
      {body}
    </ModuleErrorBoundary>
  );
}

export default ModuleBlogEdit;
