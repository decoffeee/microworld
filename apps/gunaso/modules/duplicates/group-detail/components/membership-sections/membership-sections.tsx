"use client";

import { Button, Card, Center, Loader, Stack, Text } from "@peppermint/ui";

import { HistoryTable } from "../history-table";
import { MembersTable } from "../members-table";

import type { MembershipSectionsProps } from "./membership-sections.types";

/**
 * The two tables that make up the main column — current members and the
 * full trail — sharing one loading/error branch because they are fetched
 * together (`useGroupMembershipsAndEvents`) and there is no meaningful state
 * where one loaded and the other didn't.
 *
 * **Kept as two cards, never one.** Collapsing "current" and "everything
 * that ever happened" into a single table with a status column would let an
 * unlink read as a row disappearing rather than a row moving — see
 * `HistoryTable`.
 *
 * Output states:
 * - **loading** — one small `Loader`, in place of both cards' bodies.
 * - **request-failed (retry)** — one error line with a Try again button that
 *   refetches both queries at once.
 * - **empty / no-results / read-only / archived / permission-denied /
 *   conflicting edits** — delegated to `MembersTable` and `HistoryTable`,
 *   which own their own states; see those components.
 */
export function MembershipSections({
  isLoading,
  isError,
  onRetry,
  linkedMembers,
  events,
  isUnlinking,
  onUnlink,
}: MembershipSectionsProps) {
  if (isLoading) {
    return (
      <Card withBorder p="md">
        <Center py="md">
          <Loader size="xs" />
        </Center>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card withBorder p="md">
        <Stack align="flex-start" gap={4}>
          <Text c="red" size="sm">
            Couldn’t load this group’s members and history.
          </Text>
          <Button size="xs" variant="light" onClick={onRetry}>
            Try again
          </Button>
        </Stack>
      </Card>
    );
  }

  return (
    <Stack gap="md">
      <Card withBorder p="md">
        <Text c="dimmed" fw={700} fz={11} mb="sm" tt="uppercase">
          Current members
        </Text>
        <MembersTable
          isUnlinking={isUnlinking}
          members={linkedMembers}
          onUnlink={onUnlink}
        />
      </Card>

      <Card withBorder p="md">
        <Text c="dimmed" fw={700} fz={11} mb="sm" tt="uppercase">
          Everything that ever happened here
        </Text>
        <HistoryTable events={events} />
      </Card>
    </Stack>
  );
}
