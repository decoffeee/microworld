import type {
  TaskBoardColumn,
  TaskStatus,
  TaskWithWork,
  WorkPriority,
} from "@/lib/work";

export type TaskView = "list" | "board";

// Real task `sequence` is scoped to (work, parent_task), so there is no
// cross-case manual order — "manual" is dropped and "due" is the default sort.
export type SortBy = "due" | "priority" | "name" | "created";
export type SortDir = "asc" | "desc";

// List grouping. The board is always grouped by its 5 board columns.
// "case" replaces the mock's free-form list string — real tasks belong to a case.
export type GroupBy = "status" | "priority" | "assignee" | "case";

export type DueWindow = "overdue" | "week" | "month";

export interface TaskFilters {
  /** Actor ids (`current_assignee`). */
  assignees: string[];
  priorities: WorkPriority[];
  due: DueWindow | null;
}

export interface VisibleColumns {
  priority: boolean;
  due: boolean;
  assignee: boolean;
}

export interface TaskGroup {
  key: string;
  label: string;
  tasks: TaskWithWork[];
}

// The derived, filtered + sorted views both body layouts read from. `board` is
// keyed by the 5 board columns; `childrenByParent` maps a top-level task id to
// its real sub-tasks (other WorkTask rows with `parent_task` set to it).
export interface DerivedTasks {
  board: Record<TaskBoardColumn, TaskWithWork[]>;
  list: TaskGroup[];
  total: number;
  childrenByParent: Record<string, TaskWithWork[]>;
}

// Narrowed from the mock's all/mine/team/department — mintflow has no org/unit
// picker infrastructure, so team/department aren't reachable here (see GAPS).
export type TaskBoardFilter = "all" | "mine";

// Re-exported so consumers get the view vocabulary from one place.
export type { TaskBoardColumn, TaskStatus, TaskWithWork, WorkPriority };
