import { api } from "@/lib/api";
import type { ApiResponse } from "@/lib/api";
import { isPageOutOfRange, listParams, toQuery } from "@/lib/pagination";

import { backupsErrorCode, backupsErrorStatus } from "./backups.constants";
import type { BackupRun, BackupRunPage } from "./backups.types";

/**
 * The `backups` module's API layer (`api-contracts/backups.md`).
 *
 * Three endpoints, all superadmin-only, all under `/backups/admin/runs/`. There
 * is no download, locate or restore call and there never will be over HTTP —
 * one leaked superadmin token must not be able to pull the whole database. Do
 * not add one.
 */

function statusOf(error: unknown): number | undefined {
  const status = backupsErrorStatus(error);
  if (status) return status;
  // A rejection that carried the envelope but no HTTP status: the paginator's
  // generic out-of-range answer.
  return backupsErrorCode(error) === "NOT_FOUND" ? 404 : undefined;
}

/**
 * `GET /backups/admin/runs/` — paginated, **newest requested first**, fixed
 * order. No filter, search or ordering params exist. A page past the end (or a
 * non-numeric `page`) is `NOT_FOUND`: read as an empty page, never as a failure.
 */
export async function listRuns(
  page: number,
  pageSize: number,
): Promise<BackupRunPage> {
  try {
    const response = (await api.get<BackupRun[]>("/backups/admin/runs/", {
      params: toQuery(listParams({ page, pageSize })),
    })) as ApiResponse<BackupRun[]>;
    return { rows: response.data ?? [], total: response.meta?.count ?? 0 };
  } catch (error) {
    if (isPageOutOfRange(statusOf(error), page)) return { rows: [], total: 0 };
    throw error;
  }
}

/** The newest run, or `null` for an empty history (a 200 `[]`). */
export async function getNewestRun(): Promise<BackupRun | null> {
  const { rows } = await listRuns(1, 1);
  return rows[0] ?? null;
}

/** `GET /backups/admin/runs/<id>/`. A malformed id is `NOT_FOUND`, not a validation error. */
export async function getRun(id: string): Promise<BackupRun> {
  const { data } = await api.get<BackupRun>(`/backups/admin/runs/${id}/`);
  return data;
}

/**
 * `POST /backups/admin/runs/` → **202** `status: "queued"`. Takes no body;
 * anything sent is ignored unread. `409 BACKUPS_RUN_IN_PROGRESS` means a run is
 * already open: `details.run[0]` is its id.
 */
export async function createRun(): Promise<BackupRun> {
  const { data } = await api.post<BackupRun>("/backups/admin/runs/");
  return data;
}
