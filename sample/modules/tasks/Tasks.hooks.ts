"use client";

import { useMemo } from "react";
import {
  TASK_BOARD_COLUMNS,
  TASK_LIST_STATUS_GROUPS,
  TASK_LIST_STATUS_GROUP_LABEL,
  WORK_PRIORITY,
  WORK_PRIORITY_LABEL,
  localDateOfIso,
  localDateString,
  resolveTitle,
  taskBoardColumn,
  taskListStatusGroup,
  type TaskBoardColumn,
  type TaskWithWork,
  type WorkPriority,
} from "@/lib/work";

import { PRIORITY_RANK } from "./taskPresentation";
import { useTasksStore } from "./Tasks.store";
import type {
  DerivedTasks,
  DueWindow,
  GroupBy,
  SortBy,
  SortDir,
  TaskFilters,
  TaskGroup,
} from "./Tasks.types";

/**
 * Single filter → sort → group pipeline both body layouts read from, over the
 * real cross-case `TaskWithWork[]`. Only top-level tasks (`parent_task === null`)
 * are displayed; their children (real sub-tasks) drive the completed/total count
 * and the list's expandable rows, grouped into `childrenByParent`.
 *
 * `actorName` resolves an assignee id → display name for the assignee grouping
 * (the pipeline itself has no directory access).
 */
export function useDerivedTasks(
  tasks: TaskWithWork[] | undefined,
  actorName: (id: string | null | undefined) => string,
): DerivedTasks {
  const search = useTasksStore((s) => s.search);
  const selectedMemberId = useTasksStore((s) => s.selectedMemberId);
  const filters = useTasksStore((s) => s.filters);
  const sortBy = useTasksStore((s) => s.sortBy);
  const sortDir = useTasksStore((s) => s.sortDir);
  const groupBy = useTasksStore((s) => s.groupBy);

  return useMemo(() => {
    const all = tasks ?? [];
    const childrenByParent = groupChildren(all);
    const topLevel = all.filter((t) => t.parent_task === null);

    const filtered = topLevel.filter((t) =>
      matchesFilters(t, search, selectedMemberId, filters),
    );
    const sorted = sortTasks(filtered, sortBy, sortDir);

    return {
      board: groupByBoardColumn(sorted),
      list: groupForList(sorted, groupBy, actorName),
      total: sorted.length,
      childrenByParent,
    };
  }, [
    tasks,
    search,
    selectedMemberId,
    filters,
    sortBy,
    sortDir,
    groupBy,
    actorName,
  ]);
}

// --- children (sub-tasks) ----------------------------------------------------

function groupChildren(tasks: TaskWithWork[]): Record<string, TaskWithWork[]> {
  const map: Record<string, TaskWithWork[]> = {};
  for (const task of tasks) {
    if (!task.parent_task) continue;
    (map[task.parent_task] ??= []).push(task);
  }
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => a.sequence - b.sequence);
  }
  return map;
}

// --- filtering ---------------------------------------------------------------

function matchesFilters(
  task: TaskWithWork,
  search: string,
  selectedMemberId: string | null,
  filters: TaskFilters,
): boolean {
  const q = search.trim().toLowerCase();
  if (q) {
    const haystack = [
      resolveTitle(task),
      task.case.reference_number,
      resolveTitle(task.case),
    ]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (selectedMemberId && task.current_assignee !== selectedMemberId) {
    return false;
  }

  if (
    filters.assignees.length > 0 &&
    (!task.current_assignee ||
      !filters.assignees.includes(task.current_assignee))
  ) {
    return false;
  }

  if (
    filters.priorities.length > 0 &&
    !filters.priorities.includes(task.priority)
  ) {
    return false;
  }

  if (filters.due && !matchesDue(task, filters.due)) return false;

  return true;
}

// Due windows compare `due_at`'s LOCAL date against the real clock — not a
// naive `.slice(0, 10)` of the ISO string, which is `due_at`'s UTC date and
// can land on the wrong side of a window near the actor's offset (the
// contract explicitly warns about this near UTC+05:45/Nepal). Undated tasks
// never match a due window.
function matchesDue(task: TaskWithWork, window: DueWindow): boolean {
  const due = localDateOfIso(task.due_at);
  if (!due) return false;
  const today = isoDate(0);
  if (window === "overdue") return due < today;
  const horizon = window === "week" ? isoDate(7) : isoDate(30);
  return due >= today && due <= horizon;
}

// Local-time "YYYY-MM-DD" (not toISOString, which is UTC and can slip a day).
function isoDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return localDateString(d);
}

// --- sorting -----------------------------------------------------------------

function sortTasks(
  tasks: TaskWithWork[],
  sortBy: SortBy,
  dir: SortDir,
): TaskWithWork[] {
  const factor = dir === "asc" ? 1 : -1;

  // Undated tasks always sink to the bottom, regardless of sort direction.
  if (sortBy === "due") {
    const dated = tasks.filter((t) => t.due_at);
    const undated = tasks.filter((t) => !t.due_at);
    dated.sort((a, b) => factor * a.due_at!.localeCompare(b.due_at!));
    return [...dated, ...undated];
  }

  return tasks.slice().sort((a, b) => factor * compareBy(a, b, sortBy));
}

function compareBy(a: TaskWithWork, b: TaskWithWork, sortBy: SortBy): number {
  switch (sortBy) {
    case "name":
      return resolveTitle(a).localeCompare(resolveTitle(b));
    case "priority":
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    case "created":
      return a.created_at.localeCompare(b.created_at);
    default:
      return 0;
  }
}

// --- grouping ----------------------------------------------------------------

function groupByBoardColumn(
  tasks: TaskWithWork[],
): Record<TaskBoardColumn, TaskWithWork[]> {
  const result = Object.fromEntries(
    TASK_BOARD_COLUMNS.map((col) => [col, [] as TaskWithWork[]]),
  ) as Record<TaskBoardColumn, TaskWithWork[]>;
  for (const task of tasks) {
    const column = taskBoardColumn(task.status);
    // cancelled/archived resolve to null — excluded from the board entirely.
    if (column) result[column].push(task);
  }
  return result;
}

const PRIORITY_ORDER: WorkPriority[] = [...WORK_PRIORITY].reverse();

function groupForList(
  tasks: TaskWithWork[],
  groupBy: GroupBy,
  actorName: (id: string | null | undefined) => string,
): TaskGroup[] {
  switch (groupBy) {
    case "priority":
      return fixedGroups(
        tasks,
        PRIORITY_ORDER,
        WORK_PRIORITY_LABEL,
        (t) => t.priority,
      );
    case "assignee":
      return dynamicGroups(
        tasks,
        (t) => t.current_assignee ?? "",
        (t) =>
          t.current_assignee ? actorName(t.current_assignee) : "Unassigned",
      );
    case "case":
      return dynamicGroups(
        tasks,
        (t) => t.case.id,
        (t) => resolveTitle(t.case) || t.case.reference_number,
      );
    case "status":
    default:
      // Uses the 6-bucket list grouping (board's 5 columns + a "Cancelled /
      // archived" catch-all), not `taskBoardColumn` directly — the board
      // deliberately excludes cancelled/archived, but the list must never
      // silently drop a fetched task with nowhere to show it.
      return fixedGroups(
        tasks,
        [...TASK_LIST_STATUS_GROUPS],
        TASK_LIST_STATUS_GROUP_LABEL,
        (t) => taskListStatusGroup(t.status),
      );
  }
}

// Fixed vocabulary → keep every non-empty bucket in a stable order. `keyOf` may
// return null (off-board tasks); those are dropped.
function fixedGroups<K extends string>(
  tasks: TaskWithWork[],
  order: K[],
  labels: Record<K, string>,
  keyOf: (t: TaskWithWork) => K | null,
): TaskGroup[] {
  const buckets = new Map<K, TaskWithWork[]>(order.map((k) => [k, []]));
  for (const task of tasks) {
    const key = keyOf(task);
    if (key) buckets.get(key)?.push(task);
  }
  return order.map((key) => ({
    key,
    label: labels[key],
    tasks: buckets.get(key) ?? [],
  }));
}

// Open-ended keys (assignee, case) → only surface buckets that have tasks.
function dynamicGroups(
  tasks: TaskWithWork[],
  keyOf: (t: TaskWithWork) => string,
  labelOf: (t: TaskWithWork) => string,
): TaskGroup[] {
  const buckets = new Map<string, { label: string; tasks: TaskWithWork[] }>();
  for (const task of tasks) {
    const key = keyOf(task) || "__unassigned__";
    const bucket = buckets.get(key);
    if (bucket) bucket.tasks.push(task);
    else buckets.set(key, { label: labelOf(task), tasks: [task] });
  }
  return [...buckets.entries()]
    .sort((a, b) => a[1].label.localeCompare(b[1].label))
    .map(([key, { label, tasks }]) => ({ key, label, tasks }));
}
