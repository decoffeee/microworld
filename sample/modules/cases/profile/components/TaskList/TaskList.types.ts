import type { TaskActionKind, TaskChipView } from "../../caseView";

export interface TaskListProps {
  tasks: TaskChipView[];
  /** Currently filtered task, or null for "all activity". */
  selectedId: string | null;
  onToggle: (taskId: string) => void;
  /** Run a form-free task command (start / complete / archive). */
  onAction?: (action: TaskActionKind, task: TaskChipView) => void;
  /** Task id whose command is in flight (disables its menu). */
  pendingTaskId?: string | null;
}

export interface TaskRowProps {
  task: TaskChipView;
  active: boolean;
  onToggle: (taskId: string) => void;
  onAction?: (action: TaskActionKind, task: TaskChipView) => void;
  pending: boolean;
}
