import type { TaskWithWork } from "@/lib/work";

export interface KanbanCardProps {
  task: TaskWithWork;
  /** This task's real sub-tasks (children), for the completed/total chip. */
  subtasks?: TaskWithWork[];
  overlay?: boolean;
  onCardClick?: (task: TaskWithWork) => void;
}
