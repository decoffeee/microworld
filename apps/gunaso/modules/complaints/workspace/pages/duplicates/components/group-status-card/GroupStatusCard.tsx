"use client";

import Link from "next/link";

import { Button, Card, Group, Skeleton, Stack, Text } from "@peppermint/ui";
import { ArrowSquareOutIcon, WarningIcon } from "@peppermint/ui/icons";

import { NO_GROUP_COPY } from "../../duplicates.constants";
import type { GroupStatusCardProps } from "./GroupStatusCard.types";

/**
 * "This complaint is in a group" — or plainly, isn't.
 *
 * **The question:** does this complaint currently belong to a duplicate
 * group, and if so, which one?
 *
 * "In no group" is rendered here as ordinary content, not as a warning or an
 * error state — most complaints are in no group, and treating that as
 * alarming would train the operator to distrust the page on every ordinary
 * visit.
 *
 * ## Output contract
 * - **Loading** — a skeleton the same shape as the resolved card.
 * - **Empty** (`group === null`) — `NO_GROUP_COPY`, plain text.
 * - **Request-failed** — an inline note; the parent page's own retry (via
 *   `refetch`) is not wired here to keep this a presentational component —
 *   the operator can still work Table 1/2 and the side panel independently.
 */
export function GroupStatusCard({
  group,
  isLoading,
  isError,
}: GroupStatusCardProps) {
  if (isLoading) {
    return (
      <Card component="section" padding="md" radius="md" withBorder>
        <Stack gap="xs">
          <Skeleton height={10} width={90} />
          <Skeleton height={20} width="60%" />
          <Skeleton height={12} width="35%" />
        </Stack>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card component="section" padding="md" radius="md" withBorder>
        <Group c="red" gap={6} wrap="nowrap">
          <WarningIcon aria-label="Failed" size={14} />
          <Text size="sm">
            Could not check whether this complaint is grouped.
          </Text>
        </Group>
      </Card>
    );
  }

  if (!group) {
    return (
      <Card component="section" padding="md" radius="md" withBorder>
        <Text c="dimmed" size="sm">
          {NO_GROUP_COPY}
        </Text>
      </Card>
    );
  }

  return (
    <Card component="section" padding="md" radius="md" withBorder>
      <Group align="center" justify="space-between" wrap="wrap">
        <Stack gap={2}>
          <Group gap={6}>
            <Text ff="monospace" fw={700} size="sm">
              {group.code}
            </Text>
            <Text size="sm">— {group.title}</Text>
          </Group>
          <Text c="dimmed" size="xs">
            {group.memberCount} complaints linked · group is {group.status}
          </Text>
        </Stack>

        <Button
          component={Link}
          href={`/duplicates/groups/${group.code}`}
          rightSection={<ArrowSquareOutIcon size={12} />}
          size="xs"
          variant="default"
        >
          Open the group
        </Button>
      </Group>

      {group.status === "closed" ? (
        <Text c="dimmed" mt="xs" size="xs">
          Reopening a closed group is an administrator act, done from the group
          console — there is no control for it here.
        </Text>
      ) : null}
    </Card>
  );
}
