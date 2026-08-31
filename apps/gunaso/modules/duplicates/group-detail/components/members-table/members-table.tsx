"use client";

import { Badge, Button, Table, Text } from "@peppermint/ui";

import { ComplaintStatusChip } from "@/components";

import { MEMBERSHIP_STATUS_LABELS } from "../../group-detail.constants";

import type { MembersTableProps } from "./members-table.types";

/**
 * "Current members" — the complaints presently grouped as one incident.
 *
 * **The question:** which complaints does the office currently believe
 * describe this one incident, and how far along is each one's own work?
 *
 * Each row is a live complaint, still on its own track — the `linked` chip is
 * the group's opinion, not the complaint's; `ComplaintStatusChip` is the
 * complaint's own, unrelated to grouping.
 *
 * Output states:
 * - **empty** — every membership was unlinked (or none was ever linked);
 *   renders the "No complaints are currently linked" line in place of rows.
 *   Unlinking the last one does **not** close or demote the group — see
 *   `group-detail.fixtures.ts` → `unlinkMembershipFixture`.
 * - **no-results** — N/A, no filter/search on this table.
 * - **loading / request-failed** — N/A here; the parent (`group-detail.tsx`)
 *   owns the fetch and renders its own loading/error state before this
 *   component ever mounts.
 * - **permission-denied** — N/A; the `(staff)` route layout already gates
 *   the whole page before this renders.
 * - **read-only / archived** — a closed group still renders this table with
 *   its `Unlink` action live; closing stops *new* members, it does not
 *   freeze the existing ones. The read-only-ish framing lives in the side
 *   panel, not here.
 * - **conflicting edits** — N/A; unlink is a single terminal action per row,
 *   not an editable field that can drift out of sync.
 */
export function MembersTable({
  members,
  isUnlinking,
  onUnlink,
}: MembersTableProps) {
  if (members.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        No complaints are currently linked.
      </Text>
    );
  }

  return (
    <Table verticalSpacing="xs">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Complaint</Table.Th>
          <Table.Th>Status</Table.Th>
          <Table.Th>Membership</Table.Th>
          <Table.Th />
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {members.map((member) => (
          <Table.Tr key={member.membershipId}>
            <Table.Td>
              <Text ff="monospace" fz={12}>
                {member.publicId ?? member.complaintId}
              </Text>
              <Text fz={13}>{member.title}</Text>
            </Table.Td>
            <Table.Td>
              <ComplaintStatusChip status={member.complaintStatus} />
            </Table.Td>
            <Table.Td>
              <Badge color="green" size="xs" variant="light">
                {MEMBERSHIP_STATUS_LABELS.linked}
              </Badge>
            </Table.Td>
            <Table.Td>
              <Button
                disabled={isUnlinking}
                size="xs"
                variant="subtle"
                onClick={() => onUnlink(member)}
              >
                Unlink
              </Button>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
