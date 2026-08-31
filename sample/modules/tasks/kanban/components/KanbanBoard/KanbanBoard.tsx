"use client";

import { useCallback, useMemo, useState } from "react";
import { Box } from "@peppermint/ui";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type {
  CollisionDetection,
  DragEndEvent,
  DragStartEvent,
} from "@dnd-kit/core";

import {
  TASK_BOARD_COLUMNS,
  taskBoardColumn,
  type TaskBoardColumn,
  type TaskWithWork,
} from "@/lib/work";

import { KanbanColumn } from "../KanbanColumn";
import { KanbanCard } from "../KanbanCard";
import type { KanbanBoardProps } from "./KanbanBoard.types";

const COLUMN_SET = new Set<string>(TASK_BOARD_COLUMNS);

// Prefer a column the pointer is over; otherwise fall back to the nearest card.
const collisionDetection: CollisionDetection = (args) => {
  const columnCollisions = pointerWithin({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) =>
      COLUMN_SET.has(String(c.id)),
    ),
  });
  if (columnCollisions.length > 0) return columnCollisions;
  return closestCenter(args);
};

function findTask(
  board: Record<TaskBoardColumn, TaskWithWork[]>,
  id: string | null,
): TaskWithWork | undefined {
  if (!id) return undefined;
  for (const column of TASK_BOARD_COLUMNS) {
    const found = board[column].find((t) => t.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Resolve a drop target id (a column id, or a card id) to its board column. */
function resolveColumn(
  board: Record<TaskBoardColumn, TaskWithWork[]>,
  overId: string,
): TaskBoardColumn | null {
  if (COLUMN_SET.has(overId)) return overId as TaskBoardColumn;
  const overTask = findTask(board, overId);
  return overTask ? taskBoardColumn(overTask.status) : null;
}

export function KanbanBoard({
  board,
  childrenByParent,
  onColumnDrop,
  onCardClick,
  onAddTask,
}: KanbanBoardProps) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const activeTask = useMemo(
    () => findTask(board, activeTaskId),
    [board, activeTaskId],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveTaskId(null);
      if (!over) return;

      const task = findTask(board, String(active.id));
      if (!task) return;

      const from = taskBoardColumn(task.status);
      const to = resolveColumn(board, String(over.id));
      // Same-column drops are inert: real `sequence` is case-scoped, so there is
      // no cross-case manual reorder. Only cross-column moves dispatch.
      if (!from || !to || from === to) return;

      onColumnDrop(task, from, to);
    },
    [board, onColumnDrop],
  );

  return (
    <Box
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <Box
          style={{
            display: "flex",
            gap: 4,
            overflowX: "auto",
            overflowY: "hidden",
            paddingBottom: 4,
            alignItems: "stretch",
            flex: 1,
            minHeight: 0,
          }}
        >
          {TASK_BOARD_COLUMNS.map((column) => (
            <KanbanColumn
              key={column}
              column={column}
              tasks={board[column]}
              childrenByParent={childrenByParent}
              onCardClick={onCardClick}
              onAddTask={onAddTask}
            />
          ))}
        </Box>

        <DragOverlay
          dropAnimation={{
            duration: 180,
            easing: "cubic-bezier(0.18,0.67,0.6,1.22)",
          }}
        >
          {activeTask ? (
            <KanbanCard
              task={activeTask}
              subtasks={childrenByParent[activeTask.id] ?? []}
              overlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </Box>
  );
}
