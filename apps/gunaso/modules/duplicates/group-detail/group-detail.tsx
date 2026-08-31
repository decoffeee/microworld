"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import { ModuleErrorBoundary, openReasonConfirmModal } from "@peppermint/admin";
import {
  Button,
  Card,
  Center,
  Grid,
  Loader,
  Stack,
  Text,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { useSessionUser } from "@/modules/core/auth";

import {
  EditGroupModal,
  GroupActionsPanel,
  GroupHeader,
  GroupingNotice,
  LinkMemberModal,
  MembershipSections,
} from "./components";
import { REASON_MIN_LENGTH } from "./group-detail.constants";
import {
  useCloseGroup,
  useEditGroup,
  useGroup,
  useGroupMembershipsAndEvents,
  useLinkMember,
  useMoveToUnderReview,
  useUnlinkMembership,
} from "./group-detail.hooks";
import type { GroupMembership } from "./group-detail.types";

/**
 * A duplicate group's detail — UC-009.
 *
 * **Grouping records that these complaints describe one incident. Each keeps
 * its own complaint id, complainant, attachments, timeline and tracking
 * credential — and each is still worked on its own.** Nothing on this screen
 * combines or removes a complaint; every act available here either edits the
 * group's own label, moves the group's own status, or changes one
 * membership's own status. The two tables in `MembershipSections` exist
 * specifically so an unlink can never read as a complaint going away.
 *
 * Output states:
 * - **loading** — a centered `Loader` while the group itself is in flight;
 *   `MembershipSections` owns the second loading state for members/events.
 * - **request-failed (retry)** — the group fetch failing (a bad `code`, or a
 *   transport error) renders the same not-found/retry card `ModuleRegistryEdit`
 *   uses.
 * - **empty** — a group with zero currently-linked members still renders
 *   normally; `MembersTable` owns that empty line.
 * - **permission-denied** — N/A; the `(staff)` route layout gates the whole
 *   page. The administrator-only panel is additive, not a gate.
 * - **read-only / archived** — a closed group renders every table and the
 *   full history; only the actions that would add or remove a *membership
 *   going forward* are hidden — see `GroupActionsPanel`.
 * - **conflicting edits** — N/A; single-operator fixtures. A real 409 would
 *   surface through `useAppMutation`'s own error notification.
 */
export function ModuleDuplicateGroupDetail() {
  const params = useParams<{ code: string }>();
  const code = params.code;

  const user = useSessionUser();
  const isAdministrator = Boolean(user?.isSuperuser);

  const [editOpen, setEditOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);

  const groupQuery = useGroup(code);
  const group = groupQuery.data;

  const { memberships, events, isLoading, isError, refetch } =
    useGroupMembershipsAndEvents(group?.id);

  const editGroup = useEditGroup(code, group?.id ?? "");
  const moveToUnderReview = useMoveToUnderReview(code, group?.id ?? "");
  const closeGroup = useCloseGroup(code, group?.id ?? "");
  const unlinkMembership = useUnlinkMembership(code, group?.id ?? "");
  const linkMember = useLinkMember(code, group?.id ?? "", group);

  if (groupQuery.isLoading) {
    return (
      <Center h="100%">
        <Loader size="sm" />
      </Center>
    );
  }

  if (groupQuery.isError || !group) {
    return (
      <Center h="100%" p="xl">
        <Stack align="center" gap="xs" maw={420}>
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={40}
            weight="duotone"
          />
          <Text size="sm" ta="center">
            Couldn’t load this duplicate group.
          </Text>
          <Text c="dimmed" size="xs" ta="center">
            It may not exist, or the request failed.
          </Text>
          <Button
            size="xs"
            variant="light"
            onClick={() => void groupQuery.refetch()}
          >
            Try again
          </Button>
        </Stack>
      </Center>
    );
  }

  const linkedMembers = memberships.filter(
    (row) => row.membershipStatus === "linked",
  );

  const handleUnlink = (membership: GroupMembership) => {
    openReasonConfirmModal({
      title: "Unlink this complaint",
      consequence:
        "The complaint keeps its own record and its own tracking credential. It moves out of the current members list into the history below — it is not removed from anything.",
      confirmLabel: "Unlink complaint",
      minLength: REASON_MIN_LENGTH,
      onConfirm: (reason) =>
        unlinkMembership.mutateAsync({
          membershipId: membership.membershipId,
          reason,
        }),
    });
  };

  const handleClose = () => {
    openReasonConfirmModal({
      title: "Close this group",
      consequence:
        "The group stops accepting new members. Every complaint currently linked stays linked, and each keeps being worked on its own.",
      confirmLabel: "Close group",
      minLength: REASON_MIN_LENGTH,
      onConfirm: (reason) => closeGroup.mutateAsync(reason),
    });
  };

  return (
    <ModuleErrorBoundary resetKeys={[code]}>
      <Stack gap="lg" p="md">
        <GroupHeader
          code={group.code}
          linkedCount={linkedMembers.length}
          status={group.status}
          title={group.title}
        />

        <Grid>
          <Grid.Col span={{ base: 12, md: 8 }}>
            <Stack gap="md">
              <MembershipSections
                events={events}
                isError={isError}
                isLoading={isLoading}
                isUnlinking={unlinkMembership.isPending}
                linkedMembers={linkedMembers}
                onRetry={refetch}
                onUnlink={handleUnlink}
              />
              <GroupingNotice />
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <Card withBorder p="md">
              <GroupActionsPanel
                groupId={group.id}
                groupStatus={group.status}
                isAdministrator={isAdministrator}
                isClosing={closeGroup.isPending}
                isMovingToUnderReview={moveToUnderReview.isPending}
                onCloseGroup={handleClose}
                onEditGroup={() => setEditOpen(true)}
                onLinkAnother={() => setLinkOpen(true)}
                onMoveToUnderReview={() => moveToUnderReview.mutate()}
              />
            </Card>
          </Grid.Col>
        </Grid>
      </Stack>

      <EditGroupModal
        currentSummary={group.summary}
        currentTitle={group.title}
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={async (values) => {
          await editGroup.mutateAsync(values);
        }}
      />

      <LinkMemberModal
        opened={linkOpen}
        onClose={() => setLinkOpen(false)}
        onSubmit={async (publicId) => {
          await linkMember.mutateAsync(publicId);
        }}
      />
    </ModuleErrorBoundary>
  );
}
