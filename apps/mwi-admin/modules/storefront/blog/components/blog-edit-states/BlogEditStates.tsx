"use client";

import Link from "next/link";

import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";

import { BLOG_BASE_PATH } from "../../blog.constants";
import type { BlogEditFailureProps } from "./BlogEditStates.types";

/**
 * The three states `/storefront/blog/[id]` shows before the editor does: a
 * skeleton shaped like the page, a not-found for a deleted post, and a real
 * request-failed state with a retry.
 */
export function BlogEditLoading() {
  return (
    <Stack aria-busy gap="md" p="lg" role="status">
      <Skeleton height={28} width={280} />
      <Skeleton height={40} />
      <Skeleton height={320} />
    </Stack>
  );
}

export function BlogEditNotFound() {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        This post doesn&apos;t exist
      </Title>
      <Text c="dimmed" size="sm">
        It may have been deleted, or the link is wrong.
      </Text>
      <Button component={Link} href={BLOG_BASE_PATH} size="xs" variant="light">
        Back to the blog
      </Button>
    </Stack>
  );
}

export function BlogEditFailure({ message, onRetry }: BlogEditFailureProps) {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        Couldn&apos;t load this post
      </Title>
      <Text c="dimmed" size="sm">
        {message ?? "Check the connection and try again."}
      </Text>
      <Group>
        <Button onClick={onRetry} size="xs">
          Retry
        </Button>
      </Group>
    </Stack>
  );
}
