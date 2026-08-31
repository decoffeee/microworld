/**
 * Presentational maps for the tasks module, keyed to the real work enums. Kept
 * out of `Tasks.types.ts` (types-only) and shared by the card, list row, and
 * toolbar so priority colour/order is defined once.
 */

import type { TaskStatus, WorkPriority } from "@/lib/work";

/** Badge colour per priority level. */
export const PRIORITY_COLOR: Record<WorkPriority, string> = {
  low: "gray",
  normal: "blue",
  high: "orange",
  urgent: "red",
  critical: "grape",
};

/** Sort rank — most urgent first (critical → low). */
export const PRIORITY_RANK: Record<WorkPriority, number> = {
  critical: 0,
  urgent: 1,
  high: 2,
  normal: 3,
  low: 4,
};

/** Badge colour per real task status (used in the detail modal + sub-task list). */
export const TASK_STATUS_COLOR: Record<TaskStatus, string> = {
  not_started: "gray",
  assignment_pending: "gray",
  accepted: "blue",
  in_progress: "orange",
  blocked: "red",
  review_pending: "violet",
  changes_requested: "violet",
  completed: "green",
  returned_uncompleted: "red",
  cancelled: "gray",
  archived: "gray",
};
