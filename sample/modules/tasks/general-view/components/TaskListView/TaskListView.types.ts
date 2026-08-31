import type { TaskWithWork } from "@/lib/work";
import type { TaskGroup } from "../../../Tasks.types";

export interface TaskListViewProps {
  groups: TaskGroup[];
  /** Every top-level task id → its real sub-tasks, threaded to each row. */
  childrenByParent: Record<string, TaskWithWork[]>;
  isLoading: boolean;
  total: number;
  hasActiveFilters: boolean;
  onReset: () => void;
  onOpenTask: (task: TaskWithWork) => void;
}
