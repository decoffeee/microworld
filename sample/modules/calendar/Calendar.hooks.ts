"use client";

import { useCallback, useMemo, useState } from "react";
import { notifications } from "@peppermint/ui";

import { useActorDirectory, useMyTasks } from "@/lib/work";

import { useCurrentUser } from "../auth/_shared/useCurrentUser";
import { isCalendarEligible, toCalendarTask } from "./calendarView";
import { addDays, addMonths, dayKey } from "./Calendar.utils";
import type { Task, TaskBoardFilter } from "./module.api";

export type CalendarView = "month" | "week";

export interface UseCalendarTasksResult {
  data: Task[] | undefined;
  isLoading: boolean;
  isError: boolean;
  /** Cases whose task tree failed to load — see `MyTasksResult.partialErrorCaseCount`. */
  partialErrorCaseCount: number;
  refetch: () => void;
}

/**
 * Real cross-case tasks for the calendar, scoped by the board filter
 * (All / Mine — `team`/`department` don't exist on this client, see
 * docs/GAPS.md). Sources the same `useMyTasks()` aggregation the Tasks module
 * uses, mapped down through `calendarView.ts`.
 */
export function useCalendarTasks(
  filter: TaskBoardFilter,
): UseCalendarTasksResult {
  const { user, isLoading: isUserLoading } = useCurrentUser();
  const my = useMyTasks();

  const actorDir = useActorDirectory(my.tasks.map((t) => t.current_assignee));

  const data = useMemo(() => {
    const eligible = my.tasks.filter(isCalendarEligible);
    // While the signed-in actor's id hasn't resolved yet (or failed to), a
    // "Mine" scope must show nothing rather than fall through to everyone's
    // tasks — never widen a narrowing filter because its input is missing.
    const scoped =
      filter === "mine"
        ? user
          ? eligible.filter((t) => t.current_assignee === user.id)
          : []
        : eligible;
    return scoped.map((t) => toCalendarTask(t, actorDir));
  }, [my.tasks, filter, user, actorDir]);

  return {
    data,
    isLoading: my.isLoading || (filter === "mine" && isUserLoading),
    isError: my.isError,
    partialErrorCaseCount: my.partialErrorCaseCount,
    refetch: my.refetch,
  };
}

export interface CalendarNav {
  anchor: Date;
  view: CalendarView;
  setView: (view: CalendarView) => void;
  next: () => void;
  prev: () => void;
  today: () => void;
}

/**
 * Owns the visible date window. Seeds to the real current date; prev/next
 * step by a month or a week depending on the active view.
 */
export function useCalendarNav(): CalendarNav {
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [view, setView] = useState<CalendarView>("week");

  const step = useCallback(
    (dir: 1 | -1) =>
      setAnchor((prev) =>
        view === "month" ? addMonths(prev, dir) : addDays(prev, dir * 7),
      ),
    [view],
  );

  const next = useCallback(() => step(1), [step]);
  const prev = useCallback(() => step(-1), [step]);
  const today = useCallback(() => setAnchor(new Date()), []);

  return { anchor, view, setView, next, prev, today };
}

export interface TasksByDay {
  /** dayKey → tasks due that day. */
  byDay: Map<string, Task[]>;
  /** tasks with no due date, excluded from the grid. */
  unscheduled: Task[];
}

/** Bucket tasks onto their due day (`endDate`); collect the undated ones. */
export function useTasksByDay(tasks: Task[] | undefined): TasksByDay {
  return useMemo(() => {
    const byDay = new Map<string, Task[]>();
    const unscheduled: Task[] = [];
    for (const task of tasks ?? []) {
      if (!task.endDate) {
        unscheduled.push(task);
        continue;
      }
      // endDate is a "YYYY-MM-DD" string — use it directly as the bucket key.
      const key = task.endDate;
      const bucket = byDay.get(key);
      if (bucket) bucket.push(task);
      else byDay.set(key, [task]);
    }
    return { byDay, unscheduled };
  }, [tasks]);
}

export function tasksForDay(byDay: Map<string, Task[]>, date: Date): Task[] {
  return byDay.get(dayKey(date)) ?? [];
}

const PRIORITY_RANK: Record<string, number> = {
  urgent: 3,
  important: 2,
  normal: 1,
};

/**
 * The focus strip's top tasks. Rule: the first card is always an ongoing task,
 * or — if nothing is ongoing — the highest-priority one. Then ordered by
 * priority, then soonest due. Returns up to `count` (default 4).
 */
export function useFocusTasks(tasks: Task[] | undefined, count = 4): Task[] {
  return useMemo(() => {
    return [...(tasks ?? [])]
      .sort((a, b) => {
        const ao = a.status === "ongoing" ? 1 : 0;
        const bo = b.status === "ongoing" ? 1 : 0;
        if (ao !== bo) return bo - ao;
        const pr = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (pr !== 0) return pr;
        return (a.endDate ?? "9999-99-99").localeCompare(
          b.endDate ?? "9999-99-99",
        );
      })
      .slice(0, count);
  }, [tasks, count]);
}

export function notConnected() {
  notifications.show({ message: "Not connected yet", color: "gray" });
}
