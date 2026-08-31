"use client";

import { memo } from "react";
import { Avatar, Badge, Group, Paper, Text } from "@peppermint/ui";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { ClockIcon } from "@phosphor-icons/react/dist/csr/Clock";
import { ListChecksIcon } from "@phosphor-icons/react/dist/csr/ListChecks";
import { ProhibitIcon } from "@phosphor-icons/react/dist/csr/Prohibit";

import {
  actorInitials,
  avatarColorForId,
  formatGregorian,
  isTaskBlocked,
  resolveTitle,
  WORK_PRIORITY_LABEL,
} from "@/lib/work";

import { useTasksContext } from "../../../Tasks.context";
import { PRIORITY_COLOR } from "../../../taskPresentation";
import type { KanbanCardProps } from "./KanbanCard.types";
import classes from "./KanbanCard.module.css";

function getRemainingDays(dueAt: string | null): number | null {
  if (!dueAt) return null;
  const end = new Date(dueAt);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const KanbanCard = memo(function KanbanCard({
  task,
  subtasks = [],
  overlay = false,
  onCardClick,
}: KanbanCardProps) {
  const { actorDir } = useTasksContext();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const dragProps = overlay
    ? {}
    : { ref: setNodeRef, ...attributes, ...listeners };

  const style = overlay
    ? {
        transform: "scale(1.03) rotate(0.8deg)",
        boxShadow: "0 16px 40px rgba(0,0,0,0.18)",
        cursor: "grabbing" as const,
      }
    : {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0 : 1,
        cursor: "grab" as const,
      };

  const blocked = isTaskBlocked(task.status);
  const assigneeId = task.current_assignee;
  const remainingDays = getRemainingDays(task.due_at);
  const doneSubtasks = subtasks.filter((s) => s.status === "completed").length;

  return (
    <Paper
      {...dragProps}
      style={style}
      className={overlay ? undefined : classes.card}
      withBorder
      radius="md"
      p="sm"
      onClick={
        !overlay && onCardClick && !isDragging
          ? () => onCardClick(task)
          : undefined
      }
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" mb={8}>
        <Text size="sm" fw={600} lh={1.4}>
          {resolveTitle(task)}
        </Text>
        {blocked && (
          <Badge
            color="red"
            variant="light"
            size="xs"
            radius="sm"
            leftSection={<ProhibitIcon size={10} aria-label="Blocked" />}
            style={{ flexShrink: 0 }}
          >
            Blocked
          </Badge>
        )}
      </Group>

      <Group gap={6} align="center" mb={10} wrap="nowrap">
        <Text size="xs" c="dimmed" style={{ flexShrink: 0 }}>
          {task.case.reference_number}
        </Text>
      </Group>

      <Group justify="space-between" align="center" mb={10} wrap="nowrap">
        <Group gap={6} align="center" wrap="nowrap">
          <CalendarBlankIcon
            size={14}
            weight="fill"
            color="var(--mantine-color-gray-5)"
          />
          <Text size="xs" c="dimmed">
            {formatGregorian(task.due_at) || "No due date"}
          </Text>
        </Group>
        <Badge
          variant="light"
          color={PRIORITY_COLOR[task.priority]}
          size="xs"
          radius="sm"
        >
          {WORK_PRIORITY_LABEL[task.priority]}
        </Badge>
      </Group>

      <Group justify="space-between" align="center" wrap="nowrap">
        <Group gap={12} align="center" wrap="nowrap">
          {assigneeId ? (
            <Avatar size="sm" color={avatarColorForId(assigneeId)} radius="xl">
              {actorInitials(assigneeId, actorDir)}
            </Avatar>
          ) : (
            <Text size="xs" c="dimmed">
              Unassigned
            </Text>
          )}

          {subtasks.length > 0 && (
            <Group gap={4} align="center" wrap="nowrap">
              <ListChecksIcon size={14} color="var(--mantine-color-gray-5)" />
              <Text size="xs" c="dimmed">
                {doneSubtasks}/{subtasks.length}
              </Text>
            </Group>
          )}
        </Group>

        {remainingDays !== null && (
          <Group gap={4} align="center" wrap="nowrap">
            <ClockIcon size={14} color="var(--mantine-color-gray-5)" />
            <Text size="xs" c={remainingDays < 0 ? "red.6" : "dimmed"}>
              {remainingDays < 0
                ? `${Math.abs(remainingDays)}d overdue`
                : `Remaining ${remainingDays}d`}
            </Text>
          </Group>
        )}
      </Group>
    </Paper>
  );
});
