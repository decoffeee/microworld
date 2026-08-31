import type { TaskWithWork } from "@/lib/work";

export interface TaskListRowProps {
  task: TaskWithWork;
  /** This task's real sub-tasks (children), shown when the row is expanded. */
  subtasks: TaskWithWork[];
  onOpenTask: (task: TaskWithWork) => void;
}
