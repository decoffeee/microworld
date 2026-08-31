/**
 * Shared task-board column mapping — real `TaskStatus` has 11 values; this
 * buckets them into the 5 columns confirmed via `/design-decisions` (see
 * .todo/work-integration-todo.md Phase 8). Shared by the Tasks kanban board
 * and the Dashboard TaskFlowBoard (Phase 9) so both read the same way.
 *
 * `blocked` is a flag, not a column — the backend has no "prior stage" to
 * restore a blocked task to, so a blocked task renders in `in_progress` (the
 * stage blocking realistically follows) with a blocked flag on the card,
 * mirroring the Dashboard mock's existing on-hold-as-flag convention.
 *
 * `cancelled`/`archived` are excluded from the live board entirely (terminal,
 * inert) — reachable only via the List view's status grouping (see
 * `taskListStatusGroup`), never a board column.
 */

import type { TaskStatus } from "./enums";

export const TASK_BOARD_COLUMNS = [
  "todo",
  "in_progress",
  "in_review",
  "done",
  "needs_decision",
] as const;
export type TaskBoardColumn = (typeof TASK_BOARD_COLUMNS)[number];

export const TASK_BOARD_COLUMN_LABEL: Record<TaskBoardColumn, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
  needs_decision: "Needs decision",
};

const STATUS_TO_COLUMN: Partial<Record<TaskStatus, TaskBoardColumn>> = {
  not_started: "todo",
  assignment_pending: "todo",
  accepted: "in_progress",
  in_progress: "in_progress",
  blocked: "in_progress",
  review_pending: "in_review",
  changes_requested: "in_review",
  completed: "done",
  returned_uncompleted: "needs_decision",
};

/** The board column a task's real status renders in, or `null` if it's off-board (cancelled/archived). */
export function taskBoardColumn(status: TaskStatus): TaskBoardColumn | null {
  return STATUS_TO_COLUMN[status] ?? null;
}

/** Whether a task carries the blocked flag (independent of which column it renders in). */
export function isTaskBlocked(status: TaskStatus): boolean {
  return status === "blocked";
}

/**
 * Which single named command a column-to-column drag resolves to, when the
 * move needs no additional input. `null` means the move either isn't a legal
 * drag target (e.g. dragging into "In review", which is system-driven) or
 * needs a reason-collecting modal instead (block/unblock/return-uncompleted)
 * — the board UI branches on those separately, this only covers free drags.
 *
 * This is a column-shape check only — several real statuses share a column
 * (`in_progress` holds `accepted`, `in_progress`, AND `blocked`), so a caller
 * MUST also confirm the specific task's real status permits the resolved
 * command via `availableFreeActions`/`availableFormActions` below before
 * firing it. Column membership alone is not authorization to act.
 */
export type FreeDragCommand = "start" | "complete";

export function freeDragCommandFor(
  from: TaskBoardColumn,
  to: TaskBoardColumn,
): FreeDragCommand | null {
  if (from === "todo" && to === "in_progress") return "start";
  if (from === "in_progress" && to === "done") return "complete";
  return null;
}

/**
 * The single source of truth for which free (no-input) commands are legal
 * from a task's real status — the backend is the ultimate authority (a stale
 * client guess still gets a `WORK_INVALID_STATUS_TRANSITION` 409), but this
 * keeps the board's drag handler and the detail modal's action menu from
 * disagreeing about what's offered. A `blocked` task (which visually renders
 * in "In progress" alongside `accepted`/`in_progress`) permits neither.
 */
export function availableFreeActions(
  status: TaskStatus,
): ("start" | "complete")[] {
  const actions: ("start" | "complete")[] = [];
  if (
    status === "not_started" ||
    status === "accepted" ||
    status === "changes_requested"
  )
    actions.push("start");
  if (status === "in_progress") actions.push("complete");
  return actions;
}

/** Reason-collecting command kinds legal from a task's real status — see `availableFreeActions`. */
export type TaskFormActionKind = "block" | "unblock" | "return";

export function availableFormActions(status: TaskStatus): TaskFormActionKind[] {
  const actions: TaskFormActionKind[] = [];
  if (status === "in_progress" || status === "accepted") actions.push("block");
  if (status === "blocked") actions.push("unblock");
  if (status === "in_progress" || status === "review_pending")
    actions.push("return");
  return actions;
}

/**
 * List-view status grouping — unlike `taskBoardColumn`, this never drops a
 * task: `cancelled`/`archived` (off-board) land in a catch-all `other` bucket
 * instead of vanishing, so every task fetched stays reachable from the List
 * view's default grouping even though the Board deliberately excludes them.
 */
export const TASK_LIST_STATUS_GROUPS = [
  ...TASK_BOARD_COLUMNS,
  "other",
] as const;
export type TaskListStatusGroup = (typeof TASK_LIST_STATUS_GROUPS)[number];

export const TASK_LIST_STATUS_GROUP_LABEL: Record<TaskListStatusGroup, string> =
  {
    ...TASK_BOARD_COLUMN_LABEL,
    other: "Cancelled / archived",
  };

export function taskListStatusGroup(status: TaskStatus): TaskListStatusGroup {
  return taskBoardColumn(status) ?? "other";
}
