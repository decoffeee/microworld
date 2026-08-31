/**
 * Pure real-data → dashboard-view-model mappers. Every widget except
 * MetricsRail (which stays on mock/empty-state — no real metrics endpoint
 * exists) sources its `FocusTask`/`FlowTask`/`WorkFile`/`AttentionItem`
 * objects through the functions here, so the derivation rules live in one
 * place instead of being re-invented per component.
 *
 * Kept free of React — these are plain functions over `TaskWithWork`/`WorkItem`
 * so they're trivially testable and reusable from any hook.
 */
import {
  actorInitials,
  actorLabel,
  avatarColorForId,
  formatGregorian,
  isTaskBlocked,
  localDateOfIso,
  localDateString,
  resolveTitle,
  taskBoardColumn,
  WORK_STATUS_LABEL,
  type Directory,
  type DirectoryUser,
  type TaskWithWork,
  type WorkItem,
  type WorkPriority,
} from "@/lib/work";

import type {
  AttentionItem,
  FlowColumn,
  FlowTask,
  FocusState,
  FocusTask,
  Person,
  Priority,
  WorkFile,
} from "./module.api";

/** low→low, normal→medium, high|urgent|critical→high (spec mapping). */
export function toMockPriority(priority: WorkPriority): Priority {
  if (priority === "low") return "low";
  if (priority === "normal") return "medium";
  return "high";
}

/** Deterministic per-case swatch — a real CSS custom property, not a fixed palette. */
export function swatchForCase(caseId: string): string {
  return `var(--mantine-color-${avatarColorForId(caseId)}-6)`;
}

/** Resolve an actor id to a `Person` via the directory. */
export function personFor(
  id: string,
  actorDir: Directory<DirectoryUser>,
): Person {
  return {
    name: actorLabel(id, actorDir),
    initials: actorInitials(id, actorDir),
    color: avatarColorForId(id),
  };
}

// ── Date helpers (real clock — drifts against the app's fixed mock dates
//    elsewhere, which is an accepted, existing caveat) ───────────────────────

/** Whether an ISO timestamp falls on today's local date. */
export function isToday(iso: string | null | undefined): boolean {
  const date = localDateOfIso(iso);
  return date !== null && date === localDateString();
}

/** Whether an ISO timestamp's local date is strictly before today. */
export function isPastDate(iso: string | null | undefined): boolean {
  const date = localDateOfIso(iso);
  return date !== null && date < localDateString();
}

const TASK_TERMINAL_STATUSES: TaskWithWork["status"][] = [
  "completed",
  "cancelled",
  "archived",
];

/** A task is overdue when its due date has passed and it hasn't terminated. */
export function isTaskOverdue(
  task: Pick<TaskWithWork, "due_at" | "status">,
): boolean {
  if (TASK_TERMINAL_STATUSES.includes(task.status)) return false;
  return isPastDate(task.due_at);
}

/** "Due today" / "Due <date>" / "No due date" — shared by Focus + Flow. */
export function dueLabel(dueAt: string | null | undefined): string {
  if (isToday(dueAt)) return "Due today";
  if (!dueAt) return "No due date";
  return `Due ${formatGregorian(dueAt)}`;
}

/** Whether a `completed_at` timestamp falls within the last 7 days (inclusive). */
export function completedWithinLast7Days(
  completedAt: string | null | undefined,
): boolean {
  if (!completedAt) return false;
  const then = new Date(completedAt).getTime();
  if (Number.isNaN(then)) return false;
  const now = Date.now();
  return then <= now && now - then <= 7 * 24 * 60 * 60 * 1000;
}

// ── FocusHero ────────────────────────────────────────────────────────────────

function focusState(task: TaskWithWork): FocusState {
  if (task.status === "completed") return "done";
  if (task.status === "in_progress" || isTaskBlocked(task.status))
    return "in_progress";
  return "todo";
}

/** Map a real task (already confirmed eligible/selected) to a `FocusTask`. */
export function buildFocusTask(
  task: TaskWithWork,
  actorDir: Directory<DirectoryUser>,
  currentUserId: string | null,
): FocusTask {
  const state = focusState(task);
  const assignee = task.current_assignee;
  return {
    id: task.id,
    title: resolveTitle(task),
    file: {
      name: resolveTitle(task.case),
      swatch: swatchForCase(task.case.id),
    },
    priority: toMockPriority(task.priority),
    due: dueLabel(task.due_at),
    overdue: isTaskOverdue(task),
    state,
    completedAt:
      state === "done"
        ? `Completed ${formatGregorian(task.completed_at)}`
        : undefined,
    collaborator:
      assignee && currentUserId && assignee !== currentUserId
        ? personFor(assignee, actorDir)
        : undefined,
  };
}

// ── TaskFlowBoard ────────────────────────────────────────────────────────────

/**
 * The TaskFlowBoard's own column rule — deliberately narrower than the
 * general 5-column `taskBoardColumn`: "up next" requires `not_started`
 * specifically (not `assignment_pending`, which isn't ready to pick up yet),
 * and "done" requires `completed_at` to be today (the column's hint is
 * literally "Finished today", not all-time completed).
 */
export function computeFlowColumn(
  task: Pick<TaskWithWork, "status" | "completed_at">,
): FlowColumn | null {
  switch (task.status) {
    case "not_started":
      return "up_next";
    case "accepted":
    case "in_progress":
    case "blocked":
      return "in_progress";
    case "completed":
      return isToday(task.completed_at) ? "done" : null;
    default:
      return null;
  }
}

/** Map a real task (already confirmed on-board) + its subtasks to a `FlowTask`. */
export function buildFlowTask(
  task: TaskWithWork,
  subtasks: TaskWithWork[],
  actorDir: Directory<DirectoryUser>,
): FlowTask {
  const column = computeFlowColumn(task);
  return {
    id: task.id,
    file: {
      name: resolveTitle(task.case),
      swatch: swatchForCase(task.case.id),
    },
    title: resolveTitle(task),
    dueRelative: dueLabel(task.due_at),
    // Non-null by construction — callers only build a FlowTask for tasks
    // `computeFlowColumn` already placed on the board.
    column: column ?? "up_next",
    priority: toMockPriority(task.priority),
    subtasks:
      subtasks.length > 0
        ? {
            done: subtasks.filter((t) => t.status === "completed").length,
            total: subtasks.length,
          }
        : undefined,
    // No `blocked_at` timestamp on the WorkTask DTO — leave duration empty
    // rather than inventing one.
    onHold: isTaskBlocked(task.status)
      ? { reason: "Blocked", duration: "" }
      : undefined,
    overdue: isTaskOverdue(task),
    avatar: task.current_assignee
      ? personFor(task.current_assignee, actorDir)
      : undefined,
    caseId: task.case.id,
  };
}

// ── WorkFilesRail ────────────────────────────────────────────────────────────

const OPEN_TASK_TERMINAL_STATUSES: TaskWithWork["status"][] = [
  "completed",
  "cancelled",
  "archived",
];

function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
}

function uniqueDefined(ids: (string | null | undefined)[]): string[] {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
}

/**
 * Map a case (`WorkItem`) plus its own tasks to a `WorkFile` card. `icon` is
 * fixed to `"case"` — no real category data maps to the other `CaseIconKind`
 * values, this is a known simplification.
 */
export function buildWorkFile(
  item: WorkItem,
  tasksForCase: TaskWithWork[],
  actorDir: Directory<DirectoryUser>,
  unitLabelFor: (id: string | null | undefined) => string,
  currentUserId: string | null,
): WorkFile {
  const topLevel = tasksForCase.filter((t) => t.parent_task === null);
  const openCount = topLevel.filter(
    (t) => !OPEN_TASK_TERMINAL_STATUSES.includes(t.status),
  ).length;
  const completedTop = topLevel.filter((t) => t.status === "completed").length;
  const completion = topLevel.length > 0 ? completedTop / topLevel.length : 0;

  // `currentUserId` is null while `useCurrentUser()` is still resolving (or if
  // it fails) — guard against that, or every unassigned task (`current_assignee`
  // also null) would falsely satisfy `null === null` and count as "yours".
  const yoursCount = tasksForCase.filter(
    (t) => currentUserId !== null && t.current_assignee === currentUserId,
  ).length;
  const overdueCount = tasksForCase.filter((t) => isTaskOverdue(t)).length;
  const blockers = tasksForCase.filter((t) => isTaskBlocked(t.status)).length;

  const teamIds = uniqueDefined([
    ...tasksForCase.map((t) => t.current_assignee),
    item.current_owner,
  ]).slice(0, 4);

  const now = new Date();
  return {
    id: item.id,
    name: resolveTitle(item),
    swatch: swatchForCase(item.id),
    icon: "case",
    department: unitLabelFor(item.responsible_unit),
    milestone: `Status: ${WORK_STATUS_LABEL[item.status]}`,
    openCount,
    completion,
    yoursCount,
    overdueCount,
    pinned: false,
    alert: overdueCount > 0,
    team: teamIds.map((id) => personFor(id, actorDir)),
    involvement: yoursCount,
    deadlineRank: item.due_at
      ? daysBetween(now, new Date(item.due_at))
      : Number.MAX_SAFE_INTEGER,
    blockers,
    activityRank: daysBetween(new Date(item.updated_at), now),
  };
}

// ── AttentionRail ────────────────────────────────────────────────────────────

function joinTitles(tasks: TaskWithWork[]): string {
  return tasks
    .slice(0, 2)
    .map((t) => resolveTitle(t))
    .join(" · ");
}

/**
 * Blocked + due-today attention items only — pending-assignments/pending-
 * reviews are AwaitingYou's job and must not be duplicated here.
 */
export function buildAttentionItems(tasks: TaskWithWork[]): AttentionItem[] {
  const items: AttentionItem[] = [];

  const blocked = tasks.filter((t) => isTaskBlocked(t.status));
  if (blocked.length > 0) {
    items.push({
      id: "blocked",
      tone: "hold",
      statement: `${blocked.length} task${blocked.length === 1 ? "" : "s"} blocked`,
      detail: joinTitles(blocked),
      actionLabel: "Review blocked tasks",
    });
  }

  const dueToday = tasks.filter((t) => {
    const column = taskBoardColumn(t.status);
    return (column === "todo" || column === "in_progress") && isToday(t.due_at);
  });
  if (dueToday.length > 0) {
    items.push({
      id: "due-today",
      tone: "deadline",
      statement: `${dueToday.length} task${dueToday.length === 1 ? "" : "s"} due today`,
      detail: joinTitles(dueToday),
      actionLabel: "Open tasks",
    });
  }

  return items;
}
