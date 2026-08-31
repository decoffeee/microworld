"use client";

import Link from "next/link";

import { Anchor, Button, Stack, Text } from "@peppermint/ui";
import { ArrowSquareOutIcon } from "@peppermint/ui/icons";

import { adminConsoleUrl } from "../../group-detail.constants";

import type { GroupActionsPanelProps } from "./group-actions-panel.types";

/**
 * The side panel — every lifecycle act available on this group, and, for an
 * administrator only, the deep link to the two that are not.
 *
 * **The question:** what can be done to the *group itself* from this screen,
 * as opposed to a per-membership act like Unlink that lives in the members
 * table instead?
 *
 * Every hide/show decision here follows "hidden beats disabled"
 * (`usage-doc/admin/actions.md`) — a greyed "Close this group" on an
 * already-closed group invites a click that teaches nothing, so it is
 * removed rather than disabled.
 *
 * Output states:
 * - **read-only / archived** — a closed group renders this panel with only
 *   "Edit title and summary" live; the muted note below the button stack
 *   explains why the other two are gone rather than leaving their absence
 *   unexplained.
 * - **permission-denied** — the "Administrator only" card is entirely absent
 *   for `isAdministrator: false`, never rendered disabled — reopening and
 *   splitting are console-only acts this screen has no authority over at
 *   all, not staff actions this operator merely lacks a right to click.
 * - **empty / loading / request-failed / conflicting edits** — N/A; this
 *   panel has no data of its own, only the group's current status and role
 *   flag passed down from the parent.
 */
export function GroupActionsPanel({
  groupId,
  groupStatus,
  isAdministrator,
  isMovingToUnderReview,
  isClosing,
  onLinkAnother,
  onEditGroup,
  onMoveToUnderReview,
  onCloseGroup,
}: GroupActionsPanelProps) {
  const isClosed = groupStatus === "closed";
  const isUnderReview = groupStatus === "under_review";

  return (
    <Stack gap="md">
      <Stack gap="xs">
        <Text fw={700} fz={11} tt="uppercase" c="dimmed">
          Group
        </Text>
        <Stack gap="xs">
          {!isClosed && (
            <Button variant="filled" onClick={onLinkAnother}>
              Link another complaint
            </Button>
          )}
          <Button variant="default" onClick={onEditGroup}>
            Edit title and summary
          </Button>
          {!isClosed && !isUnderReview && (
            <Button
              disabled={isMovingToUnderReview}
              loading={isMovingToUnderReview}
              variant="default"
              onClick={onMoveToUnderReview}
            >
              Move to under review
            </Button>
          )}
          {!isClosed && (
            <Button
              color="red"
              disabled={isClosing}
              loading={isClosing}
              variant="default"
              onClick={onCloseGroup}
            >
              Close this group (reason)
            </Button>
          )}
        </Stack>
        <Text c="dimmed" size="xs">
          {isClosed
            ? "This group is closed: it no longer accepts new members. Every complaint already linked stays linked, and each is still worked on its own."
            : "Closing stops the group accepting members. Members stay linked. Nothing here is ever removed from the record."}
        </Text>
      </Stack>

      {isAdministrator && (
        <Stack gap="xs">
          <Text fw={700} fz={11} tt="uppercase" c="dimmed">
            Administrator only
          </Text>
          <Text c="dimmed" size="xs">
            Reopening a closed group and splitting members into a new one happen
            in the console.
          </Text>
          <Anchor
            component={Link}
            fw={500}
            fz="xs"
            href={adminConsoleUrl(groupId)}
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            Open in console
            <ArrowSquareOutIcon aria-hidden size={12} />
          </Anchor>
        </Stack>
      )}
    </Stack>
  );
}
