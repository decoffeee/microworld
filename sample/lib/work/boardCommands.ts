"use client";

/**
 * Cross-case free-drag task commands (start/complete) — shared by every
 * surface that acts on a `TaskWithWork` picked from the aggregated set
 * (Tasks kanban board, Dashboard TaskFlowBoard). Unlike a single-case
 * profile, these can't bind a fixed `workId` at hook creation: each mutation
 * reads the acted-on task's own `.work` FK and refreshes exactly that case's
 * tree, since the aggregation mixes tasks from many different cases.
 */

import {
  notifications,
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@peppermint/ui";

import { completeTask, startTask } from "./commands";
import { getWorkErrorMessage } from "./errors";
import { workKeys } from "./queryKeys";
import type { TaskWithWork } from "./myTasks";

/** Keys a task command on `workId` must refresh (its case tree + the my-tasks root). */
function invalidateKeysFor(workId: string): QueryKey[] {
  return [workKeys.tasks(workId), workKeys.item(workId), workKeys.myActive()];
}

interface BoardCommandVars {
  task: TaskWithWork;
}

export function useBoardCommands() {
  const queryClient = useQueryClient();

  function onError(error: unknown) {
    notifications.show({ message: getWorkErrorMessage(error), color: "red" });
  }

  function invalidate(workId: string) {
    invalidateKeysFor(workId).forEach((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    );
  }

  const start = useMutation({
    mutationFn: ({ task }: BoardCommandVars) => startTask(task.id),
    onSuccess: (_data, { task }) => {
      invalidate(task.work);
      notifications.show({ message: "Task started", color: "green" });
    },
    onError,
  });

  const complete = useMutation({
    mutationFn: ({ task }: BoardCommandVars) => completeTask(task.id),
    onSuccess: (data, { task }) => {
      invalidate(task.work);
      // A review-required task completes into `review_pending`, not `completed`
      // (contract Gaps §6) — surface that instead of implying it silently closed.
      notifications.show({
        message:
          data.status === "review_pending"
            ? "Submitted for review"
            : "Task completed",
        color: "green",
      });
    },
    onError,
  });

  return { start, complete };
}
