"use client";

import { FormSection } from "@peppermint/admin";
import { Text } from "@peppermint/ui";

import { MediaSlot } from "@/components";

import {
  BLOG_COVER_AFTER_SAVE,
  BLOG_COVER_GUIDANCE,
} from "../../blog.constants";
import { useRemoveBlogCover, useUploadBlogCover } from "../../blog.hooks";
import type { BlogCoverProps } from "./BlogCover.types";

/**
 * The cover — a request of its own, one file per PATCH, `null` removes. It
 * needs a saved post, so `/new` explains instead of offering a control that
 * could not work.
 */
export function BlogCover({ post }: BlogCoverProps) {
  return (
    <FormSection title="Cover image">
      {post ? (
        <CoverSlot post={post} />
      ) : (
        <Text c="dimmed" size="sm">
          {BLOG_COVER_AFTER_SAVE}
        </Text>
      )}
    </FormSection>
  );
}

function CoverSlot({ post }: { post: NonNullable<BlogCoverProps["post"]> }) {
  const upload = useUploadBlogCover(post.id);
  const remove = useRemoveBlogCover(post.id);

  return (
    <MediaSlot
      description={BLOG_COVER_GUIDANCE}
      fit="cover"
      label="Cover"
      onRemove={() => remove.mutate()}
      onUpload={(file) => upload.mutate(file)}
      pending={upload.isPending || remove.isPending}
      previewHeight={144}
      previewWidth={256}
      url={post.cover_image_url}
    />
  );
}
