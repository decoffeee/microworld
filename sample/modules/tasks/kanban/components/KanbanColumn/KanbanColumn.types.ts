import type { ReactNode } from "react";
import type { TaskBoardColumn, TaskWithWork } from "@/lib/work";

export interface KanbanColumnProps {
  column: TaskBoardColumn;
  tasks: TaskWithWork[];
  /** Every top-level task id → its real sub-tasks, for the card count chip. */
  childrenByParent: Record<string, TaskWithWork[]>;
  onCardClick: (task: TaskWithWork) => void;
  onAddTask?: () => void;
}

export interface ColumnConfig {
  dotColor: string;
  gradient: string;
  icon: ReactNode;
}
