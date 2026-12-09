"use client";

import { StatusBadge, useFormControls } from "@peppermint/admin";
import { Button, Group, Stack, Text } from "@peppermint/ui";

import { formatBsWithGregorian } from "@/lib/bs";

import { BLOG_PUBLISH_DATE_NOTE, BLOG_STATE_TONES } from "../../blog.constants";
import type { BlogAdmin } from "../../blog.types";
import { blogState } from "../../blog.utils";
import type { BlogStateBarProps } from "./BlogStateBar.types";

/** The line beside the badge: when it went live, or why it is not. */
function stateLine(post: BlogAdmin): string {
  if (post.is_published) {
    return `Published ${formatBsWithGregorian(post.published_at_bs, post.published_at)}`;
  }
  if (post.published_at) {
    return `Unpublished — first published ${formatBsWithGregorian(post.published_at_bs, post.published_at)}`;
  }
  return "Never published";
}

/**
 * State, Publish / Unpublish and Delete — the editor's secondary acts. Save is
 * the primary one, in the form footer.
 *
 * Publish sends only `{ is_published }`, so it publishes the **saved** post:
 * while the form has unsaved changes the button is disabled and says why,
 * rather than publishing text the owner is not looking at. Unpublish and Delete
 * touch nothing in the form and stay available.
 */
export function BlogStateBar({
  post,
  pending,
  onPublish,
  onUnpublish,
  onDelete,
}: BlogStateBarProps) {
  const { isDirty } = useFormControls();

  return (
    <Stack gap={4}>
      <Group gap="sm" justify="space-between" wrap="wrap">
        <Group gap="sm">
          <StatusBadge tones={BLOG_STATE_TONES} value={blogState(post)} />
          <Text c="dimmed" size="sm">
            {stateLine(post)}
          </Text>
        </Group>
        <Group gap="xs">
          <Button color="red" onClick={onDelete} size="xs" variant="subtle">
            Delete…
          </Button>
          {post.is_published ? (
            <Button
              loading={pending}
              onClick={onUnpublish}
              size="xs"
              variant="default"
            >
              Unpublish
            </Button>
          ) : (
            <Button
              disabled={isDirty}
              loading={pending}
              onClick={onPublish}
              size="xs"
              variant="default"
            >
              Publish
            </Button>
          )}
        </Group>
      </Group>
      <Text c="dimmed" size="xs">
        {isDirty && !post.is_published
          ? "Save your changes first — Publish uses the saved post."
          : BLOG_PUBLISH_DATE_NOTE}
      </Text>
    </Stack>
  );
}
