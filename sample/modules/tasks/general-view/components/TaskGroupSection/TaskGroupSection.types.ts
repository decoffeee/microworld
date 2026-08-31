import type { TaskWithWork } from "@/lib/work";

export interface TaskGroupSectionProps {
  /**
   * The group's key. When it is one of the 5 board-column keys (`"status"`
   * grouping) the section uses that column's icon/colour; any other key
   * (priority, assignee, case) falls back to a neutral header styled from
   * the `label`.
   */
  groupKey: string;
  label: string;
  tasks: TaskWithWork[];
  /** Every top-level task id → its real sub-tasks, threaded down to each row. */
  childrenByParent: Record<string, TaskWithWork[]>;
  onOpenTask: (task: TaskWithWork) => void;
}
