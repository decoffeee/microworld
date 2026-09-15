"use client";

import Link from "next/link";

import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";

import type { ProductEditFailureProps } from "./ProductEditStates.types";

/**
 * The three states `/catalogue/products/[id]` shows before the workbench
 * itself does — `decisions.md` §9: a skeleton shaped like the region, never a
 * spinner; a real request-failed state with retry, never a faded toast.
 */
export function ProductEditLoading() {
  return (
    <Stack aria-busy gap="md" p="lg" role="status">
      <Skeleton height={28} width={280} />
      <Skeleton height={40} />
      <Skeleton height={320} />
    </Stack>
  );
}

export function ProductEditNotFound() {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        This product doesn&apos;t exist
      </Title>
      <Text c="dimmed" size="sm">
        It may have been deleted, or the link is wrong.
      </Text>
      <Button
        component={Link}
        href="/catalogue/products"
        size="xs"
        variant="light"
      >
        Back to products
      </Button>
    </Stack>
  );
}

export function ProductEditFailure({ onRetry }: ProductEditFailureProps) {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        Couldn&apos;t load this product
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
