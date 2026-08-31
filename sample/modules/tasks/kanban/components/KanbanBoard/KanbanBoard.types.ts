import type { TaskBoardColumn, TaskWithWork } from "@/lib/work";

export interface KanbanBoardProps {
  board: Record<TaskBoardColumn, TaskWithWork[]>;
  /** Top-level task id → its real sub-tasks, for the card count chip. */
  childrenByParent: Record<string, TaskWithWork[]>;
  /**
   * A card was dropped into a different column. The parent decides whether the
   * move is a free command (start/complete), opens a reason modal (needs
   * decision), or is illegal (no-op → the card snaps back from server state).
   */
  onColumnDrop: (
    task: TaskWithWork,
    from: TaskBoardColumn,
    to: TaskBoardColumn,
  ) => void;
  onCardClick: (task: TaskWithWork) => void;
  onAddTask?: () => void;
}
