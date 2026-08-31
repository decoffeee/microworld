/**
 * Cross-case task aggregation. The backend has no "my tasks across cases"
 * endpoint (docs/api-contracts/work.md Gaps §4) — only a personal work-item
 * list (`/my/active`) and a per-item task tree (`/items/{id}/tasks/`). This
 * composes the two client-side: the actor's active work items, then each
 * one's task tree, flattened into one list annotated with its parent case so
 * every task can be shown and linked back to it. User-approved aggregation
 * scope: the actor's own active work items only, not all visible work.
 */

import { useCallback, useMemo } from "react";
import { useQueries, useQuery } from "@peppermint/ui";

import { getTaskTree, listMyActiveWork } from "./api";
import { workKeys } from "./queryKeys";
import type { WorkItem, WorkTask } from "./types";

/** A task's parent case, trimmed to what a task card/row needs to render + link. */
export type TaskWorkRef = Pick<
  WorkItem,
  | "id"
  | "reference_number"
  | "title_np"
  | "title_en"
  | "title_romanized"
  | "status"
  | "priority"
>;

/**
 * A task plus its resolved parent case. `work` stays the raw FK id (`WorkTask`
 * already has it, and mutations key off it) — the resolved case summary lives
 * in the separate `case` field so it never shadows the id.
 */
export interface TaskWithWork extends WorkTask {
  case: TaskWorkRef;
}

function toWorkRef(item: WorkItem): TaskWorkRef {
  return {
    id: item.id,
    reference_number: item.reference_number,
    title_np: item.title_np,
    title_en: item.title_en,
    title_romanized: item.title_romanized,
    status: item.status,
    priority: item.priority,
  };
}

export interface MyTasksResult {
  /** Every task across the actor's active cases, flattened. */
  tasks: TaskWithWork[];
  /** The actor's active cases themselves (the aggregation root). */
  cases: WorkItem[];
  isLoading: boolean;
  /** The root `/my/active` list itself failed — the whole view has nothing to show. */
  isError: boolean;
  /**
   * Count of cases whose own task-tree query errored (fail-soft — the rest of
   * the aggregation still renders). `isError` alone can't surface this since a
   * per-case failure doesn't blank the view; a caller should show a
   * non-blocking "N case(s) couldn't load their tasks" notice when this is > 0
   * rather than let the gap pass unnoticed.
   */
  partialErrorCaseCount: number;
  refetch: () => void;
}

/**
 * Every task across the actor's own active cases — the shared source for
 * every cross-case surface (Tasks list/board, Dashboard rails, Calendar).
 * Fails soft per case: one case's task-tree query erroring drops that case's
 * tasks rather than blanking the whole view (same posture as `directory.ts`),
 * but the failure is still counted via `partialErrorCaseCount` so it's never
 * silently invisible.
 */
export function useMyTasks(): MyTasksResult {
  const casesQuery = useQuery({
    queryKey: workKeys.myActive(),
    queryFn: listMyActiveWork,
  });

  const cases = useMemo(() => casesQuery.data ?? [], [casesQuery.data]);

  const taskQueries = useQueries({
    queries: cases.map((item) => ({
      queryKey: workKeys.tasks(item.id),
      queryFn: () => getTaskTree(item.id),
      enabled: casesQuery.isSuccess,
    })),
  });

  const tasks = useMemo(() => {
    const flat: TaskWithWork[] = [];
    cases.forEach((item, index) => {
      const data = taskQueries[index]?.data;
      if (!data) return;
      const workRef = toWorkRef(item);
      data.forEach((task) => flat.push({ ...task, case: workRef }));
    });
    return flat;
  }, [cases, taskQueries]);

  const partialErrorCaseCount = useMemo(
    () => taskQueries.filter((q) => q.isError).length,
    [taskQueries],
  );

  const refetch = useCallback(() => {
    void casesQuery.refetch();
    taskQueries.forEach((q) => void q.refetch());
  }, [casesQuery, taskQueries]);

  return {
    tasks,
    cases,
    isLoading: casesQuery.isLoading || taskQueries.some((q) => q.isLoading),
    isError: casesQuery.isError,
    partialErrorCaseCount,
    refetch,
  };
}
