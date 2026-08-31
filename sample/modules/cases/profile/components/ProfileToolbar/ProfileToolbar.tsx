"use client";

import {
  ActionIcon,
  Avatar,
  Button,
  Divider,
  Group,
  Menu,
  modals,
  Skeleton,
  Text,
  Tooltip,
} from "@peppermint/ui";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { UserIcon } from "@phosphor-icons/react/dist/csr/User";

import { MonoText } from "@/components";
import { tokens } from "@/config/design";
import { SURFACE_RADIUS } from "../../../cases.styles";
import { WORK_ACTION_LABEL, type WorkActionKind } from "../../caseView";
import { splitToolbarActions } from "./ProfileToolbar.utils";
import type { ProfileToolbarProps } from "./ProfileToolbar.types";

/** Height of the profile's command strip — fixed so the page never jumps. */
const TOOLBAR_HEIGHT = 40;

/** Below this the controls collapse into one menu — the row won't fit. */
const ROW_BREAKPOINT = "md" as const;

/**
 * Archive is the one destructive command here, and it's recoverable — the
 * confirmation says which case, what changes, and how to undo it.
 */
function confirmArchive(reference: string | undefined, onConfirm: () => void) {
  modals.openConfirmModal({
    title: "Archive this case?",
    centered: true,
    children: (
      <Text size="sm">
        {reference ? `${reference} ` : "This case "}
        leaves the active case lists and its tasks stop appearing in work
        queues. You can bring it back with Restore.
      </Text>
    ),
    labels: { confirm: "Archive", cancel: "Keep case" },
    confirmProps: { color: "red" },
    styles: { inner: { padding: "1rem" } },
    onConfirm,
  });
}

/**
 * The profile's command strip: where you came from, and what you can do next.
 * Back + the case reference on the left; on wide screens the commands sit side
 * by side — who it's assigned to, when it's due, the one lifecycle step, and
 * archive as a separated icon — collapsing to a single menu on narrow ones.
 */
export function ProfileToolbar({
  reference,
  onBack,
  actions = [],
  onAction,
  actionPending,
  owner,
  dueLabel,
}: ProfileToolbarProps) {
  const { primary, secondary, canAssign, canExtendDeadline, canArchive } =
    splitToolbarActions(actions);
  const run = (action: WorkActionKind) => onAction?.(action);
  const archive = () => confirmArchive(reference, () => run("archive"));

  return (
    <Group h={TOOLBAR_HEIGHT} px="md" justify="space-between" wrap="nowrap">
      <Group gap={10} wrap="nowrap" style={{ minWidth: 0 }}>
        <Button
          size="compact-xs"
          variant="subtle"
          color="gray"
          leftSection={<ArrowLeftIcon size={14} aria-label="Back" />}
          onClick={onBack}
        >
          Back to cases
        </Button>
        {reference ? (
          <MonoText fz="12px" fw={600} c={tokens.muted} truncate>
            {reference}
          </MonoText>
        ) : (
          <Skeleton height={10} width={110} radius={SURFACE_RADIUS} />
        )}
      </Group>

      {onAction && actions.length > 0 ? (
        <>
          {/* Wide screens: one control per command, side by side. */}
          <Group
            gap={6}
            wrap="nowrap"
            visibleFrom={ROW_BREAKPOINT}
            style={{ minWidth: 0 }}
          >
            {canAssign ? (
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => run("assign")}
                leftSection={
                  owner ? (
                    <Avatar color={owner.color} radius="xl" size={16}>
                      <Text fz={8} fw={700}>
                        {owner.initials}
                      </Text>
                    </Avatar>
                  ) : (
                    <UserIcon size={13} />
                  )
                }
                aria-label={
                  owner
                    ? `Assigned to ${owner.name} — reassign this case`
                    : "Unassigned — assign this case"
                }
                styles={{ label: { fontWeight: 500 } }}
              >
                <Text fz="12px" truncate maw={130}>
                  {owner ? owner.name : "Unassigned"}
                </Text>
              </Button>
            ) : null}

            {canExtendDeadline ? (
              <Button
                size="compact-xs"
                variant="default"
                onClick={() => run("deadline")}
                leftSection={<CalendarBlankIcon size={13} />}
                aria-label={
                  dueLabel
                    ? `Due ${dueLabel} — extend the deadline`
                    : "No deadline set — set one"
                }
                styles={{ label: { fontWeight: 500 } }}
              >
                <Text fz="12px">{dueLabel || "No deadline"}</Text>
              </Button>
            ) : null}

            {(canAssign || canExtendDeadline) &&
            (primary || secondary.length) ? (
              <Divider orientation="vertical" h={20} />
            ) : null}

            {secondary.map((action) => (
              <Button
                key={action}
                size="compact-xs"
                variant="default"
                loading={actionPending}
                onClick={() => run(action)}
              >
                {WORK_ACTION_LABEL[action]}
              </Button>
            ))}

            {primary ? (
              <Button
                size="compact-xs"
                loading={actionPending}
                onClick={() => run(primary)}
              >
                {WORK_ACTION_LABEL[primary]}
              </Button>
            ) : null}

            {canArchive ? (
              <>
                <Divider orientation="vertical" h={20} />
                <Tooltip label="Archive case" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    size="sm"
                    loading={actionPending}
                    onClick={archive}
                    aria-label="Archive case"
                  >
                    <ArchiveIcon size={16} />
                  </ActionIcon>
                </Tooltip>
              </>
            ) : null}
          </Group>

          {/* Narrow screens: the same commands behind one menu. */}
          <Menu shadow="sm" width={200} position="bottom-end" withinPortal>
            <Menu.Target>
              <Button
                size="compact-xs"
                variant="default"
                hiddenFrom={ROW_BREAKPOINT}
                loading={actionPending}
                rightSection={<CaretDownIcon size={12} weight="bold" />}
              >
                Actions
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>Case actions</Menu.Label>
              {[primary, ...secondary]
                .filter((a): a is WorkActionKind => Boolean(a))
                .map((action) => (
                  <Menu.Item key={action} onClick={() => run(action)}>
                    {WORK_ACTION_LABEL[action]}
                  </Menu.Item>
                ))}
              {canAssign ? (
                <Menu.Item
                  leftSection={<UserIcon size={14} />}
                  onClick={() => run("assign")}
                >
                  {owner ? `Assigned to ${owner.name}` : "Assign"}
                </Menu.Item>
              ) : null}
              {canExtendDeadline ? (
                <Menu.Item
                  leftSection={<CalendarBlankIcon size={14} />}
                  onClick={() => run("deadline")}
                >
                  {dueLabel ? `Due ${dueLabel}` : WORK_ACTION_LABEL.deadline}
                </Menu.Item>
              ) : null}
              {canArchive ? (
                <>
                  <Menu.Divider />
                  <Menu.Item
                    color="red"
                    leftSection={<ArchiveIcon size={14} />}
                    onClick={archive}
                  >
                    {WORK_ACTION_LABEL.archive}
                  </Menu.Item>
                </>
              ) : null}
            </Menu.Dropdown>
          </Menu>
        </>
      ) : null}
    </Group>
  );
}
