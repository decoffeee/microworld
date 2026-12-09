"use client";

import Link from "next/link";

import { Button, Group, Skeleton, Stack, Text, Title } from "@peppermint/ui";

import type { CampaignFailureProps } from "./CampaignStates.types";

/**
 * The three states `/campaigns/[id]` shows before the page itself does: a
 * skeleton shaped like the page (never a spinner), a request-failed state with
 * Retry, and a not-found that says what probably happened — only a
 * never-published draft can be deleted, so a colleague may have done it.
 *
 * Output contract: these ARE the loading / request-failed / not-found states;
 * empty and pending-mutation are N/A.
 */
export function CampaignLoading() {
  return (
    <Stack aria-busy gap="md" p="lg" role="status">
      <Skeleton height={28} width={300} />
      <Skeleton height={20} width={200} />
      <Skeleton height={220} />
      <Skeleton height={260} />
    </Stack>
  );
}

export function CampaignNotFound() {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        This campaign doesn&apos;t exist
      </Title>
      <Text c="dimmed" size="sm">
        It was deleted meanwhile, or the link is wrong.
      </Text>
      <Button component={Link} href="/campaigns" size="xs" variant="light">
        Back to campaigns
      </Button>
    </Stack>
  );
}

export function CampaignFailure({ onRetry }: CampaignFailureProps) {
  return (
    <Stack align="flex-start" gap="xs" p="lg">
      <Title order={2} size="h4">
        Couldn&apos;t load this campaign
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
