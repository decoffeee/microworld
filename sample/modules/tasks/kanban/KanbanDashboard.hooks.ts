"use client";

import { useCallback, useMemo, useState } from "react";

import {
  availableFormActions,
  availableFreeActions,
  freeDragCommandFor,
  useBoardCommands,
  useMyTasks,
  type TaskBoardColumn,
  type TaskWithWork,
} from "@/lib/work";

import { useCurrentUser } from "../../auth/_shared/useCurrentUser";
import type { TaskCommandKind } from "./components/TaskCommandModal";
import type { TaskBoardFilter } from "../Tasks.types";

export interface UseTasksResult {
  tasks: TaskWithWork[];
  /** The actor's active cases (the create-task case picker reads from this). */
  cases: ReturnType<typeof useMyTasks>["cases"];
  isLoading: boolean;
  isError: boolean;
  /** Cases whose task tree failed to load — see `MyTasksResult.partialErrorCaseCount`. */
  partialErrorCaseCount: number;
  refetch: () => void;
}

/**
 * The cross-case task set for the board/list, scoped by the board filter.
 * `all` = every task across the actor's active cases; `mine` = only tasks the
 * signed-in actor is the current assignee of (`team`/`department` don't exist
 * on the mintflow client — see docs/GAPS.md).
 */
export function useTasks(filter: TaskBoardFilter): UseTasksResult {
  const { user } = useCurrentUser();
  const my = useMyTasks();

  const tasks = useMemo(() => {
    if (filter === "mine" && user) {
      return my.tasks.filter((t) => t.current_assignee === user.id);
    }
    return my.tasks;
  }, [my.tasks, filter, user]);

  return {
    tasks,
    cases: my.cases,
    isLoading: my.isLoading,
    isError: my.isError,
    partialErrorCaseCount: my.partialErrorCaseCount,
    refetch: my.refetch,
  };
}

export interface PendingCommand {
  kind: TaskCommandKind;
  task: TaskWithWork;
}

export interface UseKanbanBoardResult {
  /** A card was dropped from one board column into another. */
  onColumnDrop: (
    task: TaskWithWork,
    from: TaskBoardColumn,
    to: TaskBoardColumn,
  ) => void;
  /** Open a reason-collecting command (block/unblock/return) for a task directly. */
  openCommand: (kind: TaskCommandKind, task: TaskWithWork) => void;
  /** The currently open reason-collecting command modal, if any. */
  command: PendingCommand | null;
  closeCommand: () => void;
  start: (task: TaskWithWork) => void;
  complete: (task: TaskWithWork) => void;
  /** Whether a free command (start/complete) is in flight, for the detail modal's spinner. */
  actionPending: boolean;
}

/**
 * Board drag interaction rules (confirmed design decisions): "To do" → "In
 * progress" and "In progress" → "Done" fire their command immediately;
 * "In progress" → "Needs decision" opens the return-uncompleted reason modal;
 * every other cross-column drop is illegal and is silently rejected — the
 * card snaps back because the board's `tasks` prop never changed (no
 * optimistic local reorder state exists to revert).
 *
 * Column membership alone is NOT enough to authorize a command: several real
 * statuses share a column (`in_progress` renders `accepted`, `in_progress`,
 * AND `blocked` together), so every branch below also checks the dropped
 * task's own real status via `availableFreeActions`/`availableFormActions` —
 * e.g. a `blocked` task dragged to "Done" or "Needs decision" must reject,
 * not fire `complete`/`return` on a task that isn't actually in progress.
 */
export function useKanbanBoard(): UseKanbanBoardResult {
  const { start, complete } = useBoardCommands();
  const [command, setCommand] = useState<PendingCommand | null>(null);

  const openCommand = useCallback(
    (kind: TaskCommandKind, task: TaskWithWork) => {
      setCommand({ kind, task });
    },
    [],
  );

  const closeCommand = useCallback(() => setCommand(null), []);

  const onColumnDrop = useCallback(
    (task: TaskWithWork, from: TaskBoardColumn, to: TaskBoardColumn) => {
      const freeCommand = freeDragCommandFor(from, to);
      if (
        freeCommand === "start" &&
        availableFreeActions(task.status).includes("start")
      ) {
        start.mutate({ task });
        return;
      }
      if (
        freeCommand === "complete" &&
        availableFreeActions(task.status).includes("complete")
      ) {
        complete.mutate({ task });
        return;
      }
      if (
        from === "in_progress" &&
        to === "needs_decision" &&
        availableFormActions(task.status).includes("return")
      ) {
        openCommand("return", task);
        return;
      }
      // Anything else — a column-mapped move the task's real status doesn't
      // permit (e.g. a blocked task dragged out), or a cross-column drop that
      // was never a legal target (into "In review", "Done" → anywhere) —
      // isn't authorized. Reject, no command fires; the card snaps back.
    },
    [start, complete, openCommand],
  );

  return {
    onColumnDrop,
    openCommand,
    command,
    closeCommand,
    start: (task) => start.mutate({ task }),
    complete: (task) => complete.mutate({ task }),
    actionPending: start.isPending || complete.isPending,
  };
}
