"use client";

import Link from "next/link";

import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";

import { COLLECTIONS_BASE_PATH } from "../../collections.constants";
import type { CollectionFailureProps } from "./CollectionStates.types";

/**
 * What `/storefront/collections/[id]` shows before the page itself does: a
 * skeleton shaped like it, a real not-found, and a request-failed with retry.
 */
export function CollectionLoading() {
  return (
    <Stack aria-busy gap="md" p="lg" role="status">
      <Skeleton height={28} width={320} />
      <Skeleton height={240} />
      <Skeleton height={160} />
    </Stack>
  );
}

export function CollectionNotFound() {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        This collection doesn&apos;t exist
      </Title>
      <Text c="dimmed" size="sm">
        It may have been deleted, or the link is wrong.
      </Text>
      <Button
        component={Link}
        href={COLLECTIONS_BASE_PATH}
        size="xs"
        variant="light"
      >
        Back to collections
      </Button>
    </Stack>
  );
}

export function CollectionFailure({
  message,
  onRetry,
}: CollectionFailureProps) {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        Couldn&apos;t load this collection
      </Title>
      <Text c="dimmed" size="sm">
        {message}
      </Text>
      <Group>
        <Button onClick={onRetry} size="xs">
          Retry
        </Button>
      </Group>
    </Stack>
  );
}
