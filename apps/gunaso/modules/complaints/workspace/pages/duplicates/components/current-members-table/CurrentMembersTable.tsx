"use client";

import { openReasonConfirmModal } from "@peppermint/admin";
import {
  Badge,
  Button,
  Group,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@peppermint/ui";
import {
  LinkBreakIcon,
  LinkSimpleIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { MINIMUM_UNLINK_REASON_LENGTH } from "../../duplicates.constants";
import type { CurrentMembersTableProps } from "./CurrentMembersTable.types";

/**
 * Table 1 — "Currently linked with this complaint".
 *
 * **The question:** which other complaints does the operator's own complaint
 * currently share a group with, right now?
 *
 * Deliberately shows *only* active memberships. Pairing this with
 * `MembershipHistoryTrail` (Table 2) below it is on purpose — collapsing the
 * two into one table with a status column would make an unlink look like a
 * row disappearing, i.e. a deletion, which nothing on this screen ever does.
 *
 * A plain Mantine `Table`, not `DataTableShell` — this is a fixed, unpaged
 * list of at most a handful of rows; the shell's toolbar, filters and
 * pagination chrome would answer questions this table doesn't have.
 *
 * ## Output contract
 * - **Loading** — three skeleton rows.
 * - **Empty** — "No other complaints are currently linked." (the operator's
 *   own complaint is the group's only active member — real content, not an
 *   error).
 * - **Request-failed** — inline note, no retry wired here (see
 *   `GroupStatusCard`'s own note on why).
 * - **Permission-denied / Read-only / Archived / Conflicting-edits** — N/A;
 *   every staff member who can open this tab may unlink from it, this table
 *   never shows a closed complaint any differently, and nothing here is
 *   edited in place.
 */
export function CurrentMembersTable({
  members,
  isLoading,
  isError,
  onUnlink,
  pendingMembershipId,
}: CurrentMembersTableProps) {
  if (isLoading) {
    return (
      <Stack gap="xs">
        <Skeleton height={32} />
        <Skeleton height={32} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Group c="red" gap={6} wrap="nowrap">
        <WarningIcon aria-label="Failed" size={14} />
        <Text size="sm">Could not load the current members.</Text>
      </Group>
    );
  }

  if (!members || members.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        No other complaints are currently linked.
      </Text>
    );
  }

  return (
    <Table verticalSpacing="xs">
      <Table.Tbody>
        {members.map((member) => (
          <Table.Tr key={member.membershipId}>
            <Table.Td>
              <Stack gap={6}>
                <Group gap={6} wrap="nowrap">
                  <Text ff="monospace" fz="xs">
                    {member.publicId ?? "—"}
                  </Text>
                  <Text fz="sm" truncate>
                    {member.title}
                  </Text>
                </Group>

                <Group gap="xs" justify="space-between" wrap="wrap">
                  <Badge
                    color="green"
                    leftSection={<LinkSimpleIcon size={10} />}
                    size="sm"
                    variant="light"
                  >
                    linked
                  </Badge>
                  <Button
                    color="gray"
                    leftSection={<LinkBreakIcon size={12} />}
                    loading={pendingMembershipId === member.membershipId}
                    onClick={() =>
                      openReasonConfirmModal({
                        title: "Unlink this complaint",
                        consequence:
                          "The membership is not deleted — it moves into the history table below, and a new link can always be made later.",
                        confirmLabel: "Unlink",
                        minLength: MINIMUM_UNLINK_REASON_LENGTH,
                        onConfirm: (reason) => onUnlink(member, reason),
                      })
                    }
                    size="xs"
                    variant="subtle"
                  >
                    Unlink
                  </Button>
                </Group>
              </Stack>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
