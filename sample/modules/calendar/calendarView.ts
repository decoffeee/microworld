/**
 * Real `TaskWithWork` → calendar `Task` view-model. Pure functions, no React,
 * so the derivation rules live in one place instead of being re-invented in
 * the hook. Only top-level tasks with a non-terminal status are
 * calendar-eligible — a calendar is a forward-looking due-date surface, not a
 * historical log, so completed/cancelled/archived/returned-uncompleted work
 * (and real sub-tasks, which have no card of their own here) are excluded.
 * Eligible tasks with no `due_at` still pass through — the existing
 * `useTasksByDay` bucketing already routes those into its "unscheduled" count
 * rather than the grid, and that count should stay honest.
 */
import {
  actorLabel,
  isTaskBlocked,
  localDateOfIso,
  resolveTitle,
  type Directory,
  type DirectoryUser,
  type TaskStatus as RealTaskStatus,
  type TaskWithWork,
  type WorkPriority,
} from "@/lib/work";

import type { Task, TaskPriority, TaskStatus } from "./module.api";

const CALENDAR_EXCLUDED_STATUSES: RealTaskStatus[] = [
  "completed",
  "cancelled",
  "archived",
  "returned_uncompleted",
];

export function isCalendarEligible(task: TaskWithWork): boolean {
  return (
    task.parent_task === null &&
    !CALENDAR_EXCLUDED_STATUSES.includes(task.status)
  );
}

/** not_started/assignment_pending → new; accepted/in_progress → in progress;
 *  blocked/review_pending/changes_requested → on hold (paused on someone else). */
function toCalendarStatus(status: RealTaskStatus): TaskStatus {
  if (status === "accepted" || status === "in_progress") return "ongoing";
  if (
    isTaskBlocked(status) ||
    status === "review_pending" ||
    status === "changes_requested"
  ) {
    return "hold";
  }
  return "inbox";
}

/** low/normal → normal; high → important; urgent/critical → urgent. */
function toCalendarPriority(priority: WorkPriority): TaskPriority {
  if (priority === "high") return "important";
  if (priority === "urgent" || priority === "critical") return "urgent";
  return "normal";
}

/** Map an already-confirmed-eligible task (see `isCalendarEligible`) to a `Task`. */
export function toCalendarTask(
  task: TaskWithWork,
  actorDir: Directory<DirectoryUser>,
): Task {
  return {
    id: task.id,
    title: resolveTitle(task),
    status: toCalendarStatus(task.status),
    priority: toCalendarPriority(task.priority),
    assignee: task.current_assignee
      ? actorLabel(task.current_assignee, actorDir)
      : "Unassigned",
    // `due_at` is a full timestamp — bucket by the actor's LOCAL date, not a
    // naive slice (which would take the timestamp's UTC date instead).
    endDate: localDateOfIso(task.due_at) ?? undefined,
    description: task.description,
  };
}
