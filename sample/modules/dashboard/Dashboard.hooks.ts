"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { notifications, useQuery } from "@peppermint/ui";

import {
  availableFreeActions,
  freeDragCommandFor,
  isTaskBlocked,
  listMyActiveWork,
  listMyPendingAssignments,
  listMyPendingReviews,
  resolveTitle,
  taskBoardColumn,
  unitLabel,
  useActorDirectory,
  useBoardCommands,
  useMyTasks,
  useUnitDirectory,
  workKeys,
  type TaskBoardColumn,
  type TaskWithWork,
} from "@/lib/work";

import { useCurrentUser } from "../auth/_shared/useCurrentUser";
import { useDashboardStore } from "./Dashboard.store";
import type { FocusPickerOption } from "./components/FocusHero/components/FocusPicker";
import {
  buildAttentionItems,
  buildFlowTask,
  buildFocusTask,
  buildWorkFile,
  completedWithinLast7Days,
  computeFlowColumn,
  dueLabel,
  isTaskOverdue,
  personFor,
  swatchForCase,
  toMockPriority,
} from "./dashboardView";
import { FOCUS_LIMIT, WIP_LIMIT, fetchDashboard } from "./module.api";
import type {
  AttentionItem,
  FlowColumn,
  FlowTask,
  FocusState,
  FocusTask,
  Kpi,
  Person,
  WorkFile,
} from "./module.api";

export type DashboardVariant = "populated" | "empty";

/** Shared "no backend yet" feedback for inert actions across the module. */
export function notConnected(): void {
  notifications.show({ message: "Not connected yet", color: "gray" });
}

/**
 * MetricsRail-only preview data. No real metrics endpoint exists, so this
 * stays on the mock `fetchDashboard` payload — the "Today"/"First run"
 * toggle in `Dashboard.tsx` now only swaps this KPI/momentum sample, since
 * every other widget below reads real data.
 */
export function useMetricsPreview(variant: DashboardVariant = "populated") {
  return useQuery({
    queryKey: ["dashboard", "metrics-preview", variant],
    queryFn: () => fetchDashboard(variant),
  });
}

/* ── Live "Awaiting you" reads (unchanged — already real) ─────────────────── */

export function useMyActiveWork() {
  return useQuery({
    queryKey: workKeys.myActive(),
    queryFn: listMyActiveWork,
  });
}

export function useMyPendingAssignments() {
  return useQuery({
    queryKey: workKeys.myPendingAssignments(),
    queryFn: listMyPendingAssignments,
  });
}

export function useMyPendingReviews() {
  return useQuery({
    queryKey: workKeys.myPendingReviews(),
    queryFn: listMyPendingReviews,
  });
}

// ── Work-file ranking (spec §7 — involvement → deadline → blockers → activity;
//    never alphabetical) ─────────────────────────────────────────────────────

export function rankWorkFiles(files: WorkFile[]): WorkFile[] {
  return [...files].sort(
    (a, b) =>
      b.involvement - a.involvement ||
      a.deadlineRank - b.deadlineRank ||
      b.blockers - a.blockers ||
      a.activityRank - b.activityRank,
  );
}

// ── Rate readout gate (spec §11 — never "0%") ────────────────────────────────

export const RATE_EMPTY_COPY =
  "Not enough data yet — check back after a few more completed tasks.";

/** A rate KPI shows its value only once it has enough history (N ≥ threshold). */
export function hasEnoughData(kpi: Kpi): boolean {
  if (kpi.kind !== "rate") return true;
  const n = kpi.sampleN ?? 0;
  return n >= (kpi.rateThreshold ?? 5);
}

// ── Focus + flow board (real data) ───────────────────────────────────────────

function isUrgent(task: FlowTask): boolean {
  return (
    task.priority === "high" &&
    (task.overdue || task.dueRelative === "Due today")
  );
}

/** The TaskFlowBoard's 3 columns map onto the general 5-column board vocabulary
 *  this way, so `freeDragCommandFor`/`availableFreeActions` (which speak the
 *  5-column vocabulary) can gate a flow-board drag without reimplementing it. */
const FLOW_TO_BOARD_COLUMN: Record<FlowColumn, TaskBoardColumn> = {
  up_next: "todo",
  in_progress: "in_progress",
  done: "done",
};

interface SwapOffer {
  incoming: FlowTask;
}

function uniqueDefinedIds(ids: (string | null | undefined)[]): string[] {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
}

function groupSubtasksByParent(
  tasks: TaskWithWork[],
): Map<string, TaskWithWork[]> {
  const map = new Map<string, TaskWithWork[]>();
  for (const task of tasks) {
    if (!task.parent_task) continue;
    const list = map.get(task.parent_task) ?? [];
    list.push(task);
    map.set(task.parent_task, list);
  }
  return map;
}

function sortBySoonestDue(tasks: TaskWithWork[]): TaskWithWork[] {
  return [...tasks].sort((a, b) => {
    if (!a.due_at && !b.due_at) return 0;
    if (!a.due_at) return 1;
    if (!b.due_at) return -1;
    return a.due_at.localeCompare(b.due_at);
  });
}

export interface DashboardBoard {
  isLoading: boolean;
  isError: boolean;
  partialErrorCaseCount: number;
  refetch: () => void;

  // FocusHero
  focus: FocusTask[];
  team: Person[];
  doneThisWeek: number;
  onHoldNow: number;
  toggleFocusDone: (id: string) => void;
  setFocusState: (id: string, state: FocusState) => void;
  onContinue: (task: FocusTask) => void;

  // FocusPicker
  pickerOptions: FocusPickerOption[];
  focusTaskIds: string[];
  toggleFocusTask: (id: string) => void;

  // TaskFlowBoard
  flowByColumn: Record<FlowColumn, FlowTask[]>;
  wipCount: number;
  wipFull: boolean;
  moveFlow: (taskId: string, to: FlowColumn) => void;
  quickComplete: (taskId: string) => void;

  // AttentionRail / WorkFilesRail
  attention: AttentionItem[];
  workFiles: WorkFile[];

  // Auto-focus swap offer (spec §5) — never silently overwrites a manual pick
  swapOffer: SwapOffer | null;
  acceptSwap: (replaceFocusId: string) => void;
  dismissSwap: () => void;
}

/**
 * Real cross-case data, shaped for every dashboard widget except MetricsRail.
 * Sources `useMyTasks()` (same cross-case aggregation the Tasks module uses)
 * and calls the shared `useBoardCommands()` mutations for every action —
 * every mutating action is gated by the real task's status via
 * `availableFreeActions`/`freeDragCommandFor` and no-ops (or, for a drag move,
 * notifies) when the backend wouldn't actually allow the transition.
 */
export function useDashboardBoard(): DashboardBoard {
  const router = useRouter();
  const { user } = useCurrentUser();
  const currentUserId = user?.id ?? null;

  const my = useMyTasks();
  const { start, complete } = useBoardCommands();

  const focusTaskIds = useDashboardStore((s) => s.focusTaskIds);
  const setFocusTaskIds = useDashboardStore((s) => s.setFocusTaskIds);

  const [swapOffer, setSwapOffer] = useState<SwapOffer | null>(null);

  const actorIds = useMemo(
    () => [
      ...my.tasks.map((t) => t.current_assignee),
      ...my.cases.map((c) => c.current_owner),
    ],
    [my.tasks, my.cases],
  );
  const unitIds = useMemo(
    () => my.cases.map((c) => c.responsible_unit),
    [my.cases],
  );
  const actorDir = useActorDirectory(actorIds);
  const unitDir = useUnitDirectory(unitIds);
  const unitLabelFor = useCallback(
    (id: string | null | undefined) => unitLabel(id, unitDir),
    [unitDir],
  );

  const findTask = useCallback(
    (id: string) => my.tasks.find((t) => t.id === id),
    [my.tasks],
  );

  // ── FocusHero readouts ──────────────────────────────────────────────────

  const team = useMemo(() => {
    const ids = uniqueDefinedIds(my.tasks.map((t) => t.current_assignee));
    return ids.map((id) => personFor(id, actorDir));
  }, [my.tasks, actorDir]);

  const doneThisWeek = useMemo(
    () =>
      my.tasks.filter(
        (t) =>
          t.status === "completed" && completedWithinLast7Days(t.completed_at),
      ).length,
    [my.tasks],
  );

  const onHoldNow = useMemo(
    () => my.tasks.filter((t) => isTaskBlocked(t.status)).length,
    [my.tasks],
  );

  const focus = useMemo(
    () =>
      focusTaskIds
        .map((id) => findTask(id))
        .filter((t): t is TaskWithWork => Boolean(t))
        .map((t) => buildFocusTask(t, actorDir, currentUserId)),
    [focusTaskIds, findTask, actorDir, currentUserId],
  );

  // Selected ids that still resolve to a real task — the store may hold an id
  // whose task later moved on/was archived/its case exited `useMyActiveWork()`;
  // that shouldn't count against the FOCUS_LIMIT cap (a stale id can never
  // consume a slot no one can see or clear).
  const validFocusTaskIds = useMemo(
    () => focusTaskIds.filter((id) => findTask(id) !== undefined),
    [focusTaskIds, findTask],
  );

  // ── FocusPicker options — todo/in_progress column, PLUS anything currently
  // selected (even if it's drifted out of that column) so a pick is always
  // visible and deselectable, never silently un-removable ──────────────────

  const pickerOptions = useMemo<FocusPickerOption[]>(() => {
    const eligible = my.tasks.filter((t) => {
      if (t.parent_task !== null) return false; // subtasks aren't focus candidates
      if (focusTaskIds.includes(t.id)) return true;
      const column = taskBoardColumn(t.status);
      return column === "todo" || column === "in_progress";
    });
    return sortBySoonestDue(eligible).map((t) => ({
      id: t.id,
      title: resolveTitle(t),
      file: { name: resolveTitle(t.case), swatch: swatchForCase(t.case.id) },
      priority: toMockPriority(t.priority),
      due: dueLabel(t.due_at),
      overdue: isTaskOverdue(t),
    }));
  }, [my.tasks, focusTaskIds]);

  // Add is capped by the VALID count, not the raw store length, so a stale id
  // never permanently locks the picker; remove always passes through.
  const toggleFocusTask = useCallback(
    (id: string) => {
      if (focusTaskIds.includes(id)) {
        setFocusTaskIds(focusTaskIds.filter((f) => f !== id));
        return;
      }
      if (validFocusTaskIds.length >= FOCUS_LIMIT) return;
      setFocusTaskIds([...focusTaskIds, id]);
    },
    [focusTaskIds, validFocusTaskIds, setFocusTaskIds],
  );

  // ── TaskFlowBoard ─────────────────────────────────────────────────────────

  const subtasksByParent = useMemo(
    () => groupSubtasksByParent(my.tasks),
    [my.tasks],
  );

  const flowByColumn = useMemo(() => {
    const result: Record<FlowColumn, FlowTask[]> = {
      up_next: [],
      in_progress: [],
      done: [],
    };
    for (const task of my.tasks) {
      if (task.parent_task !== null) continue; // subtasks render as a count, not their own card
      const column = computeFlowColumn(task);
      if (!column) continue;
      const subtasks = subtasksByParent.get(task.id) ?? [];
      result[column].push(buildFlowTask(task, subtasks, actorDir));
    }
    return result;
  }, [my.tasks, subtasksByParent, actorDir]);

  const wipCount = flowByColumn.in_progress.length;
  const wipFull = wipCount >= WIP_LIMIT;

  // ── WorkFilesRail ─────────────────────────────────────────────────────────

  const workFiles = useMemo(() => {
    const tasksByCase = new Map<string, TaskWithWork[]>();
    for (const task of my.tasks) {
      const list = tasksByCase.get(task.case.id) ?? [];
      list.push(task);
      tasksByCase.set(task.case.id, list);
    }
    return my.cases.map((item) =>
      buildWorkFile(
        item,
        tasksByCase.get(item.id) ?? [],
        actorDir,
        unitLabelFor,
        currentUserId,
      ),
    );
  }, [my.cases, my.tasks, actorDir, unitLabelFor, currentUserId]);

  // ── AttentionRail ─────────────────────────────────────────────────────────

  const attention = useMemo(() => buildAttentionItems(my.tasks), [my.tasks]);

  // ── Actions — all gated by the real task's status, none fire blind ──────

  // Reads the store fresh via `getState()` rather than closing over
  // `focusTaskIds` — this only runs inside a mutation's `onSuccess`, which can
  // fire well after the user has changed their focus picks mid-flight; a
  // captured value here would silently overwrite that intervening change.
  const promoteToFocusIfUrgent = useCallback(
    (task: TaskWithWork) => {
      const flowTask = buildFlowTask(
        task,
        subtasksByParent.get(task.id) ?? [],
        actorDir,
      );
      if (!isUrgent(flowTask)) return;
      const current = useDashboardStore.getState().focusTaskIds;
      if (current.includes(task.id)) return;
      const validCurrent = current.filter((id) => findTask(id) !== undefined);
      if (validCurrent.length < FOCUS_LIMIT) {
        setFocusTaskIds([...current, task.id]);
      } else {
        setSwapOffer({ incoming: flowTask });
      }
    },
    [subtasksByParent, actorDir, findTask, setFocusTaskIds],
  );

  const toggleFocusDone = useCallback(
    (id: string) => {
      const task = findTask(id);
      // No "un-complete" — a done task's checkbox is inert.
      if (!task || task.status === "completed") return;
      if (availableFreeActions(task.status).includes("complete")) {
        complete.mutate({ task });
      }
    },
    [findTask, complete],
  );

  const setFocusState = useCallback(
    (id: string, state: FocusState) => {
      const task = findTask(id);
      if (!task) return;
      if (
        state === "done" &&
        availableFreeActions(task.status).includes("complete")
      ) {
        complete.mutate({ task });
      } else if (
        state === "in_progress" &&
        availableFreeActions(task.status).includes("start")
      ) {
        start.mutate({ task });
      }
      // "todo" has no real revert command — no-op.
    },
    [findTask, start, complete],
  );

  const onContinue = useCallback(
    (focusTask: FocusTask) => {
      const task = findTask(focusTask.id);
      if (!task) return;
      if (availableFreeActions(task.status).includes("start")) {
        start.mutate({ task });
      } else {
        router.push(`/cases/${task.case.id}`);
      }
    },
    [findTask, start, router],
  );

  const moveFlow = useCallback(
    (taskId: string, to: FlowColumn) => {
      const task = findTask(taskId);
      if (!task) return;
      const from = taskBoardColumn(task.status);
      if (!from) return;

      const command = freeDragCommandFor(from, FLOW_TO_BOARD_COLUMN[to]);
      if (!command || !availableFreeActions(task.status).includes(command)) {
        notifications.show({
          color: "yellow",
          message: "That move isn't available for this task right now.",
        });
        return;
      }

      // WIP is a soft warning only (spec §6/backend has no WIP concept) — it
      // never blocks a legitimate transition, only flags it.
      if (to === "in_progress" && wipFull) {
        notifications.show({
          color: "yellow",
          message:
            "In progress is full. Finish or hand off one task before starting another.",
        });
      }

      if (command === "start") {
        start.mutate(
          { task },
          { onSuccess: () => promoteToFocusIfUrgent(task) },
        );
      } else {
        complete.mutate({ task });
      }
    },
    [findTask, start, complete, wipFull, promoteToFocusIfUrgent],
  );

  const quickComplete = useCallback(
    (taskId: string) => {
      const task = findTask(taskId);
      if (!task) return;
      if (availableFreeActions(task.status).includes("complete")) {
        complete.mutate({ task });
      }
    },
    [findTask, complete],
  );

  const acceptSwap = useCallback(
    (replaceFocusId: string) => {
      setSwapOffer((offer) => {
        if (!offer) return null;
        const next = focusTaskIds.filter((id) => id !== replaceFocusId);
        setFocusTaskIds([...next, offer.incoming.id]);
        return null;
      });
    },
    [focusTaskIds, setFocusTaskIds],
  );

  const dismissSwap = useCallback(() => setSwapOffer(null), []);

  return {
    isLoading: my.isLoading,
    isError: my.isError,
    partialErrorCaseCount: my.partialErrorCaseCount,
    refetch: my.refetch,

    focus,
    team,
    doneThisWeek,
    onHoldNow,
    toggleFocusDone,
    setFocusState,
    onContinue,

    pickerOptions,
    focusTaskIds: validFocusTaskIds,
    toggleFocusTask,

    flowByColumn,
    wipCount,
    wipFull,
    moveFlow,
    quickComplete,

    attention,
    workFiles,

    swapOffer,
    acceptSwap,
    dismissSwap,
  };
}

// ── Task-detail drawer (spec §15) ────────────────────────────────────────────

export function useDrawer() {
  const [task, setTask] = useState<FlowTask | null>(null);
  const open = useCallback((next: FlowTask) => setTask(next), []);
  const close = useCallback(() => setTask(null), []);
  return { task, opened: task !== null, open, close };
}
