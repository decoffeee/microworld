/**
 * `backups` digest (`api-contracts/backups.md`) — the read row and the few
 * shapes the module derives from it. There is no write payload: `POST` takes no
 * body, and every field of a run is server-owned.
 */

export type BackupRunStatus = "queued" | "running" | "succeeded" | "failed";

/** `""` unless `status === "failed"`. Branch on this, never on `error`. */
export type BackupFailureCode =
  | ""
  | "not_postgres"
  | "pg_dump_missing"
  | "timed_out"
  | "directory_unwritable"
  | "dump_failed"
  | "interrupted"
  | "never_started";

export interface BackupRunRequester {
  id: string;
  username: string;
}

export interface BackupRun {
  id: string;
  status: BackupRunStatus;
  /** `null` only when the requesting account was later deleted. */
  requested_by: BackupRunRequester | null;
  /** UTC. */
  requested_at: string;
  /** `null` while queued, and on `never_started`. */
  started_at: string | null;
  finished_at: string | null;
  /** Whole seconds; `null` until it ends, and on `never_started`. */
  duration_seconds: number | null;
  /** A name, never a path. `""` unless it succeeded. */
  file_name: string;
  size_bytes: number | null;
  /** 64 lower-case hex on success, else `""`. */
  sha256: string;
  is_file_kept: boolean;
  /** Set when retention deleted the file — the field that means "removed". */
  file_deleted_at: string | null;
  error_code: BackupFailureCode;
  /** The server's fixed display sentence for `error_code`, or `""`. */
  error: string;
}

/** One page of history, in the shape `DataTableShell`'s `dataKey`/`paginationKey` read. */
export interface BackupRunPage {
  rows: BackupRun[];
  total: number;
}

/**
 * What the screen knows about the newest run, read once and handed to the
 * button and the notice so they cannot disagree.
 */
export interface BackupsActivity {
  /** The freshest copy of the newest run, or `null` for an empty history. */
  current: BackupRun | null;
  /** Epoch ms of the most recent fetch that touched it — the screen's "now". */
  now: number;
  /** True once the newest-run read has answered. */
  isReady: boolean;
  /** Whether "Back up now" may be pressed. */
  canStart: boolean;
}
