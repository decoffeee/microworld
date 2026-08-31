"use client";

import {
  ActionIcon,
  Avatar,
  Box,
  Divider,
  Group,
  Menu,
  notifications,
  Paper,
  Stack,
  Text,
} from "@peppermint/ui";
import { FlagIcon } from "@phosphor-icons/react/dist/csr/Flag";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { BuildingsIcon } from "@phosphor-icons/react/dist/csr/Buildings";
import { EyeSlashIcon } from "@phosphor-icons/react/dist/csr/EyeSlash";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/csr/DotsThree";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/csr/ArrowSquareOut";
import { UserSwitchIcon } from "@phosphor-icons/react/dist/csr/UserSwitch";
import { PlayIcon } from "@phosphor-icons/react/dist/csr/Play";
import { CopySimpleIcon } from "@phosphor-icons/react/dist/csr/CopySimple";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";

import {
  actorInitials,
  actorLabel,
  avatarColorForId,
  formatDatePair,
  resolveTitle,
  unitLabel,
  WORK_PRIORITY_LABEL,
  WORK_STATUS_LABEL,
} from "@/lib/work";
import { MonoText, StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  CARD_BRAND_WASH,
  CARD_SURFACE,
  PRIORITY_STYLE,
  STATUS_STYLE,
  SURFACE_RADIUS,
} from "../../../cases.styles";
import { notConnected } from "../../../Cases.hooks";
import type { CaseCardMenuProps, CaseCardProps } from "./CaseCard.types";

export function CaseCard({
  workCase,
  onOpen,
  actorDir,
  unitDir,
}: CaseCardProps) {
  const status = STATUS_STYLE[workCase.status];
  const priority = PRIORITY_STYLE[workCase.priority];
  const title = resolveTitle(workCase);
  const ownerName = actorLabel(workCase.current_owner, actorDir);
  const ownerInitials = actorInitials(workCase.current_owner, actorDir);
  const unit = unitLabel(workCase.responsible_unit, unitDir);
  const due = formatDatePair(workCase.due_at, workCase.due_at_bs);
  const restricted = workCase.visibility_mode !== "organizational";

  return (
    <Paper
      withBorder
      h={400}
      radius={SURFACE_RADIUS}
      p="lg"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(workCase)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(workCase);
        }
      }}
      style={{
        cursor: "pointer",
        height: "100%",
        // Column flex so the footer block can sit on the bottom edge.
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Row 1: reference number · actions */}
      <Group justify="space-between" align="center" wrap="nowrap" mb="xs">
        <MonoText fz="10px" c={tokens.muted} fw={600} tt="uppercase">
          {workCase.reference_number}
        </MonoText>
        <CaseCardMenu workCase={workCase} onOpen={onOpen} />
      </Group>

      {/* Heading */}
      <Text fw={700} fz="19px" lineClamp={2} style={{ lineHeight: 1.25 }}>
        {title}
      </Text>

      {/* Objective */}
      <Text
        c={tokens.muted2}
        fz="xs"
        mt={8}
        lineClamp={3}
        style={{ lineHeight: 1.5 }}
      >
        {workCase.objective}
      </Text>

      {/* Organization + priority */}
      <Group gap={8} mt="md" wrap="wrap">
        <StatusPill
          border={tokens.lineStrong}
          bg="transparent"
          fg={tokens.muted2}
          fz="11px"
        >
          <BuildingsIcon size={11} color={tokens.muted} />
          {unit}
        </StatusPill>
        <StatusPill fg={priority.fg} bg={priority.bg} fz="11px" px={10} py={5}>
          <FlagIcon size={12} weight="fill" color={priority.fg} />
          {WORK_PRIORITY_LABEL[workCase.priority]}
        </StatusPill>
        {restricted && (
          <StatusPill
            border={tokens.lineStrong}
            bg="transparent"
            fg={tokens.muted2}
            fz="11px"
          >
            <EyeSlashIcon size={11} color={tokens.muted} />
            Restricted
          </StatusPill>
        )}
      </Group>

      {/* Footer: accountable owner · due date — always flush to the bottom */}
      <Box mt="auto">
        <Divider variant="dashed" color={tokens.line} mt="md" mb="md" />

        <Group justify="space-between" align="center" wrap="nowrap">
          <Avatar
            size="xs"
            radius="xl"
            color={avatarColorForId(workCase.current_owner)}
          >
            {ownerInitials}
          </Avatar>

          <Box ta="right" style={{ flexShrink: 0 }}>
            <Group gap={5} wrap="nowrap" align="center" justify="flex-end">
              <CalendarBlankIcon size={13} color={tokens.muted} />
              <MonoText fz="11px" c={tokens.muted}>
                {due || "No deadline"}
              </MonoText>
            </Group>
            {workCase.review_required && (
              <MonoText fz="10px" c={tokens.muted}>
                Review req.
              </MonoText>
            )}
          </Box>
        </Group>
      </Box>
    </Paper>
  );
}

/** Copy the case reference, reporting success/failure to the user. */
async function copyReference(reference: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(reference);
    notifications.show({ message: `Copied ${reference}`, color: "green" });
  } catch {
    notifications.show({
      message: "Couldn't copy the reference number",
      color: "red",
    });
  }
}

/** Top-right dots menu — stops propagation so it never opens the case. */
function CaseCardMenu({ workCase, onOpen }: CaseCardMenuProps) {
  return (
    <Menu shadow="sm" width={190} position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="sm"
          radius="xl"
          aria-label={`${workCase.reference_number} actions`}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <DotsThreeIcon size={18} weight="bold" />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Menu.Label>Case actions</Menu.Label>
        <Menu.Item
          leftSection={<ArrowSquareOutIcon size={14} />}
          onClick={() => onOpen(workCase)}
        >
          Open case
        </Menu.Item>
        <Menu.Item
          leftSection={<UserSwitchIcon size={14} />}
          onClick={notConnected}
        >
          Assign owner
        </Menu.Item>
        <Menu.Item leftSection={<PlayIcon size={14} />} onClick={notConnected}>
          Start work
        </Menu.Item>
        <Menu.Divider />
        <Menu.Item
          leftSection={<CopySimpleIcon size={14} />}
          onClick={() => copyReference(workCase.reference_number)}
        >
          Copy reference
        </Menu.Item>
        <Menu.Item
          color="red"
          leftSection={<ArchiveIcon size={14} />}
          onClick={notConnected}
        >
          Archive
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
