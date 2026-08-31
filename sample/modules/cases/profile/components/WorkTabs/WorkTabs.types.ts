import type {
  ActivityView,
  CaseView,
  TaskActionKind,
  TaskChipView,
} from "../../caseView";
import type { WorkTab } from "../../CaseProfile.hooks";

export interface WorkTabsProps {
  view: CaseView;
  activity: ActivityView[];
  tab: WorkTab;
  onTabChange: (tab: WorkTab) => void;
  /** Currently filtered task, or null for "all activity". */
  selectedTaskId: string | null;
  onToggleTask: (taskId: string) => void;
  /** Run a form-free task command (start / complete / archive). */
  onTaskAction?: (action: TaskActionKind, task: TaskChipView) => void;
  /** Task id whose command is in flight (disables its menu). */
  pendingTaskId?: string | null;
  /** Task title the activity feed is filtered to, if any. */
  filterLabel?: string;
  onClearFilter?: () => void;
  /** Opens the create-task form (Tasks tab only). */
  onCreateTask?: () => void;
  /** Opens the record-activity form (Activity tab only). */
  onRecordActivity?: () => void;
  /** Opens the attach-file flow (Files tab only). */
  onAttachFile?: () => void;
  /** Opens the submit-evidence form (Evidence tab only). */
  onSubmitEvidence?: () => void;
  /** The case's organization, for scoping the documents reads. */
  organizationId?: string | null;
}
