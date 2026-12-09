"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import type { QueryClient } from "@tanstack/react-query";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "./backups.api";
import {
  BACKUP_IN_PROGRESS_MESSAGE,
  BACKUP_POLL_INTERVAL_MS,
  BACKUP_QUEUED_MESSAGE,
  backupsConflictRunId,
  backupsErrorCode,
} from "./backups.constants";
import type { BackupRun, BackupsActivity } from "./backups.types";
import { canStartBackup, isOpenStatus } from "./backups.utils";

/**
 * The module's data layer.
 *
 * The history table fetches through its own `DataTableShell` `queryGetFn`
 * (`api.listRuns`). What lives here is everything the shell cannot give the
 * header: the **newest run**, the **open run's poll**, and the one mutation.
 *
 * ## One open run, always the newest
 *
 * `backups.md` → Run state machine: at most one run is open (a database unique
 * index) and it is always the newest row. So there is no "which run am I
 * following" state to hold — `useNewestRun` answers it, the poll follows
 * whatever it reports as open, and a `409`'s `details.run[0]` is the same row.
 */

export const backupKeys = createQueryKeys("backups");

const newestKey = backupKeys.list({ scope: "newest" });

/**
 * The history's first row. Keyed under `backupKeys.lists()`, so invalidating
 * the lists (a queued run, a finished run, a retention sweep) refreshes it
 * together with the table.
 */
export function useNewestRun() {
  return useQuery({
    queryKey: newestKey,
    queryFn: api.getNewestRun,
  });
}

/**
 * Fetch one run, and refresh the history when the fetch shows it moved.
 *
 * **Why the invalidation lives in the query function.** The table must follow
 * the poll — queued → running, running → finished — and, on `succeeded`,
 * retention may have deleted older files, so the *whole* history is stale
 * (`backups.md` → Retention). A query function runs exactly once per fetch, so
 * the comparison against the cached copy fires once per transition without an
 * effect. Only `lists()` is invalidated: invalidating the run's own key would
 * refetch it, find it unchanged, and loop.
 */
async function pollRun(
  queryClient: QueryClient,
  id: string,
): Promise<BackupRun> {
  const previous = queryClient.getQueryData<BackupRun>(backupKeys.detail(id));
  const run = await api.getRun(id);
  const moved = previous
    ? previous.status !== run.status
    : !isOpenStatus(run.status);
  if (moved)
    void queryClient.invalidateQueries({ queryKey: backupKeys.lists() });
  return run;
}

/**
 * `GET /backups/admin/runs/<id>/` every 10 s **only while** the run is `queued`
 * or `running`; never in a background tab (on focus the next fetch catches up).
 * A finished run is never refetched.
 */
export function useBackupRun(id: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: backupKeys.detail(id ?? ""),
    queryFn: () => pollRun(queryClient, id ?? ""),
    enabled: id !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && isOpenStatus(status) ? BACKUP_POLL_INTERVAL_MS : false;
    },
    refetchIntervalInBackground: false,
    staleTime: (query) => {
      const status = query.state.data?.status;
      return status && !isOpenStatus(status) ? Infinity : 0;
    },
  });
}

/**
 * Everything the button and the notice need to agree on.
 *
 * `now` is **the time of the last fetch**, not the wall clock: reading the
 * clock during render is impure, and a clock that ticks would need an effect.
 * The poll refreshes it every 10 s while a run is open, which is exactly when
 * elapsed time and the 5- and 30-minute thresholds matter.
 */
export function useBackupsActivity(): BackupsActivity {
  const newestQuery = useNewestRun();
  const newest = newestQuery.data ?? null;
  const openId = newest && isOpenStatus(newest.status) ? newest.id : null;
  const runQuery = useBackupRun(openId);

  const current = runQuery.data ?? newest;
  const now = Math.max(newestQuery.dataUpdatedAt, runQuery.dataUpdatedAt);
  const isReady = newestQuery.isSuccess;

  return {
    current,
    now,
    isReady,
    canStart: isReady && canStartBackup(current, now),
  };
}

/**
 * "Back up now". `202` with the queued run.
 *
 * - **Success:** seed the run's own cache entry (so its first poll compares
 *   against `queued`) and refresh the history — the newest row is now this one,
 *   which is what starts the poll.
 * - **`409 BACKUPS_RUN_IN_PROGRESS`:** not a failure to the user. Someone
 *   (another tab, another session) already queued one; warm `details.run[0]`
 *   and refresh the history so the poll follows it. The notification says so.
 */
export function useCreateBackup() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: () => api.createRun(),
    successMessage: BACKUP_QUEUED_MESSAGE,
    errorMessage: (error) =>
      backupsErrorCode(error) === "BACKUPS_RUN_IN_PROGRESS"
        ? BACKUP_IN_PROGRESS_MESSAGE
        : getApiErrorMessage(error),
    invalidateKeys: [backupKeys.lists()],
    onSuccess: (run) => {
      queryClient.setQueryData(backupKeys.detail(run.id), run);
    },
    onError: (error) => {
      if (backupsErrorCode(error) !== "BACKUPS_RUN_IN_PROGRESS") return;
      const openId = backupsConflictRunId(error);
      if (openId) {
        void queryClient.prefetchQuery({
          queryKey: backupKeys.detail(openId),
          queryFn: () => pollRun(queryClient, openId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: backupKeys.lists() });
    },
  });
}
