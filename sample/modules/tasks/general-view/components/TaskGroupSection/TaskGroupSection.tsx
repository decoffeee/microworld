"use client";

import { useState } from "react";
import { ActionIcon, Box, Collapse, Group, Text } from "@peppermint/ui";
import { SpinnerGapIcon } from "@phosphor-icons/react/dist/csr/SpinnerGap";
import { TrayIcon } from "@phosphor-icons/react/dist/csr/Tray";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/csr/HourglassMedium";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";
import { MinusIcon } from "@phosphor-icons/react/dist/csr/Minus";

import { type TaskBoardColumn } from "@/lib/work";

import { TaskListRow } from "../TaskListRow";
import type { TaskGroupSectionProps } from "./TaskGroupSection.types";

interface StatusConfig {
  icon: React.ReactNode;
  headerBg: string;
  headerBorder: string;
  countBg: string;
  countColor: string;
  iconColor: string;
}

// Mirrors KanbanColumn's palette so the list's "status" grouping reads as the
// same visual system as the board's 5 columns.
const STATUS_CONFIG: Record<TaskBoardColumn, StatusConfig> = {
  todo: {
    icon: <TrayIcon size={13} weight="fill" />,
    headerBg: "var(--mantine-color-blue-0)",
    headerBorder: "var(--mantine-color-blue-2)",
    countBg: "var(--mantine-color-blue-1)",
    countColor: "var(--mantine-color-blue-8)",
    iconColor: "var(--mantine-color-blue-5)",
  },
  in_progress: {
    icon: <SpinnerGapIcon size={13} weight="fill" />,
    headerBg: "var(--mantine-color-orange-0)",
    headerBorder: "var(--mantine-color-orange-2)",
    countBg: "var(--mantine-color-orange-1)",
    countColor: "var(--mantine-color-orange-8)",
    iconColor: "var(--mantine-color-orange-6)",
  },
  in_review: {
    icon: <HourglassMediumIcon size={13} weight="fill" />,
    headerBg: "var(--mantine-color-violet-0)",
    headerBorder: "var(--mantine-color-violet-2)",
    countBg: "var(--mantine-color-violet-1)",
    countColor: "var(--mantine-color-violet-8)",
    iconColor: "var(--mantine-color-violet-6)",
  },
  done: {
    icon: <CheckCircleIcon size={13} weight="fill" />,
    headerBg: "var(--mantine-color-green-0)",
    headerBorder: "var(--mantine-color-green-2)",
    countBg: "var(--mantine-color-green-1)",
    countColor: "var(--mantine-color-green-8)",
    iconColor: "var(--mantine-color-green-6)",
  },
  needs_decision: {
    icon: <WarningIcon size={13} weight="fill" />,
    headerBg: "var(--mantine-color-red-0)",
    headerBorder: "var(--mantine-color-red-2)",
    countBg: "var(--mantine-color-red-1)",
    countColor: "var(--mantine-color-red-8)",
    iconColor: "var(--mantine-color-red-5)",
  },
};

// Fallback for non-status groupings (priority / assignee / case). Header text
// comes from the `label` prop; colours stay neutral.
const NEUTRAL_CONFIG: StatusConfig = {
  icon: <TrayIcon size={13} weight="fill" />,
  headerBg: "var(--mantine-color-gray-0)",
  headerBorder: "var(--mantine-color-gray-2)",
  countBg: "var(--mantine-color-gray-2)",
  countColor: "var(--mantine-color-gray-7)",
  iconColor: "var(--mantine-color-gray-5)",
};

function isBoardColumnKey(key: string): key is TaskBoardColumn {
  return key in STATUS_CONFIG;
}

export function TaskGroupSection({
  groupKey,
  label,
  tasks,
  childrenByParent,
  onOpenTask,
}: TaskGroupSectionProps) {
  const [open, setOpen] = useState(true);
  const cfg = isBoardColumnKey(groupKey)
    ? STATUS_CONFIG[groupKey]
    : NEUTRAL_CONFIG;

  if (tasks.length === 0) return null;

  return (
    <Box>
      <Group
        px="md"
        gap="xs"
        style={{
          cursor: "pointer",
          userSelect: "none",
          backgroundColor: cfg.headerBg,
          borderBottom: `1px solid ${cfg.headerBorder}`,
          borderTop: `1px solid ${cfg.headerBorder}`,
          minHeight: 36,
          paddingTop: 6,
          paddingBottom: 6,
        }}
        onClick={() => setOpen((o) => !o)}
      >
        <Box
          style={{
            color: cfg.iconColor,
            display: "flex",
            alignItems: "center",
          }}
        >
          {cfg.icon}
        </Box>

        <Text size="xs" fw={600} c="dark.6">
          {label}
        </Text>

        <Box
          px={7}
          py={1}
          style={{
            borderRadius: 999,
            backgroundColor: cfg.countBg,
            display: "inline-flex",
            alignItems: "center",
          }}
        >
          <Text size="xs" fw={600} style={{ color: cfg.countColor }}>
            {tasks.length}
          </Text>
        </Box>

        <Group gap={4} ml="auto" wrap="nowrap">
          <ActionIcon
            size="xs"
            variant="subtle"
            color="gray"
            aria-label={open ? "Collapse group" : "Expand group"}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((o) => !o);
            }}
          >
            <MinusIcon size={12} />
          </ActionIcon>
        </Group>
      </Group>

      <Collapse expanded={open}>
        {tasks.map((task) => (
          <TaskListRow
            key={task.id}
            task={task}
            subtasks={childrenByParent[task.id] ?? []}
            onOpenTask={onOpenTask}
          />
        ))}
      </Collapse>
    </Box>
  );
}
