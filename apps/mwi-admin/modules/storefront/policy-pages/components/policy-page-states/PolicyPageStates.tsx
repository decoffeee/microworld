"use client";

import Link from "next/link";

import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";

import type { PolicyPageFailureProps } from "./PolicyPageStates.types";

/** What `/storefront/pages/[id]` shows before the editor does. */
export function PolicyPageLoading() {
  return (
    <Stack aria-busy gap="md" p="lg" role="status">
      <Skeleton height={28} width={280} />
      <Skeleton height={40} />
      <Skeleton height={320} />
    </Stack>
  );
}

export function PolicyPageNotFound() {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        This page doesn&apos;t exist
      </Title>
      <Text c="dimmed" size="sm">
        It may have been deleted, or the link is wrong.
      </Text>
      <Button
        component={Link}
        href="/storefront/pages"
        size="xs"
        variant="light"
      >
        Back to policy pages
      </Button>
    </Stack>
  );
}

export function PolicyPageFailure({ onRetry }: PolicyPageFailureProps) {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        Couldn&apos;t load this page
      </Title>
      <Text c="dimmed" size="sm">
        Check the connection and try again.
      </Text>
      <Group>
        <Button onClick={onRetry} size="xs">
          Retry
        </Button>
      </Group>
    </Stack>
  );
}
