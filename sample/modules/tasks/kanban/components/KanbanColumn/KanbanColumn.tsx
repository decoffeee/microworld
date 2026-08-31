"use client";

import { memo, useMemo } from "react";
import { ActionIcon, Badge, Box, Group, Stack, Text } from "@peppermint/ui";
import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { TrayIcon } from "@phosphor-icons/react/dist/csr/Tray";
import { SpinnerGapIcon } from "@phosphor-icons/react/dist/csr/SpinnerGap";
import { HourglassMediumIcon } from "@phosphor-icons/react/dist/csr/HourglassMedium";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { TASK_BOARD_COLUMN_LABEL, type TaskBoardColumn } from "@/lib/work";

import { KanbanCard } from "../KanbanCard";
import type { ColumnConfig, KanbanColumnProps } from "./KanbanColumn.types";

const COLUMN_CONFIG: Record<TaskBoardColumn, ColumnConfig> = {
  todo: {
    dotColor: "blue",
    gradient: "var(--mantine-color-blue-1)",
    icon: (
      <TrayIcon
        size={14}
        weight="fill"
        style={{ color: "var(--mantine-color-blue-5)" }}
      />
    ),
  },
  in_progress: {
    dotColor: "orange",
    gradient: "var(--mantine-color-orange-1)",
    icon: (
      <SpinnerGapIcon
        size={14}
        weight="fill"
        style={{ color: "var(--mantine-color-orange-6)" }}
      />
    ),
  },
  in_review: {
    dotColor: "violet",
    gradient: "var(--mantine-color-violet-1)",
    icon: (
      <HourglassMediumIcon
        size={14}
        weight="fill"
        style={{ color: "var(--mantine-color-violet-6)" }}
      />
    ),
  },
  done: {
    dotColor: "green",
    gradient: "var(--mantine-color-green-1)",
    icon: (
      <CheckCircleIcon
        size={14}
        weight="fill"
        style={{ color: "var(--mantine-color-green-6)" }}
      />
    ),
  },
  needs_decision: {
    dotColor: "red",
    gradient: "var(--mantine-color-red-1)",
    icon: (
      <WarningIcon
        size={14}
        weight="fill"
        style={{ color: "var(--mantine-color-red-5)" }}
      />
    ),
  },
};

export const KanbanColumn = memo(function KanbanColumn({
  column,
  tasks,
  childrenByParent,
  onCardClick,
  onAddTask,
}: KanbanColumnProps) {
  const config = COLUMN_CONFIG[column];
  const { active } = useDndContext();
  const { setNodeRef, isOver } = useDroppable({ id: column });
  const isDragging = active !== null;

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);

  return (
    <Box
      ref={setNodeRef}
      style={{
        minWidth: 280,
        maxWidth: 340,
        flex: "1 0 280px",
        alignSelf: "stretch",
        borderRadius: "var(--mantine-radius-md)",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        background: `linear-gradient(to top, ${config.gradient} 0%, var(--mantine-color-gray-0) 90%)`,
        border:
          isDragging && isOver
            ? "1px solid var(--mantine-color-gray-4)"
            : "1px solid var(--mantine-color-gray-2)",
        boxShadow:
          isDragging && isOver
            ? "inset 0 0 0 1px var(--mantine-color-gray-3)"
            : undefined,
        transition: "border-color 0.2s ease, box-shadow 0.2s ease",
      }}
    >
      <Box px="sm" pt="sm" pb="sm">
        <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
          <Group gap={8} align="center" wrap="nowrap" style={{ minWidth: 0 }}>
            {config.icon}
            <Text fw={600} size="xs" truncate c="dark.6">
              {TASK_BOARD_COLUMN_LABEL[column]}
            </Text>
            <Badge variant="light" color={config.dotColor} size="xs">
              {tasks.length}
            </Badge>
          </Group>

          {onAddTask && (
            <ActionIcon
              radius="xs"
              variant="subtle"
              color="gray"
              size="xs"
              aria-label="New task"
              onClick={onAddTask}
              style={{ flexShrink: 0 }}
            >
              <PlusIcon weight="bold" size={14} />
            </ActionIcon>
          )}
        </Group>
      </Box>

      <Box
        px="sm"
        pb="xs"
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {tasks.length > 0 ? (
          <Box
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: "auto",
              overflowX: "hidden",
            }}
          >
            <SortableContext
              items={taskIds}
              strategy={verticalListSortingStrategy}
            >
              <Stack gap={4}>
                {tasks.map((task) => (
                  <KanbanCard
                    key={task.id}
                    task={task}
                    subtasks={childrenByParent[task.id] ?? []}
                    onCardClick={onCardClick}
                  />
                ))}
              </Stack>
            </SortableContext>
          </Box>
        ) : (
          <Box
            style={{
              flex: 1,
              minHeight: 120,
              width: "100%",
              border: "2px dashed var(--mantine-color-gray-3)",
              borderRadius: "var(--mantine-radius-md)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text size="xs" c="dimmed">
              No tasks
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
});
