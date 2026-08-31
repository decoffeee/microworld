import type { TaskWithWork } from "@/lib/work";
import type { TaskCommandKind } from "../TaskCommandModal";

export interface TaskDetailModalProps {
  task: TaskWithWork | null;
  /** This task's real sub-tasks (children). */
  subtasks: TaskWithWork[];
  /** Whether a free command (start/complete) is currently in flight. */
  actionPending?: boolean;
  onClose: () => void;
  onStart: (task: TaskWithWork) => void;
  onComplete: (task: TaskWithWork) => void;
  onCommand: (kind: TaskCommandKind, task: TaskWithWork) => void;
}
