import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type { BackupFailureCode, BackupRunStatus } from "./backups.types";

// ─── Gating ──────────────────────────────────────────────────────────────────

/**
 * The permission keys the screen is gated on. All three are `requires_superadmin`
 * in `registry_export.json`; the list key stands for the whole module because
 * `create` and `read` both declare a `requires` dependency on it.
 */
export const BACKUPS_LIST_PERMISSION = "backups.backup_run.list";

// ─── Timing ──────────────────────────────────────────────────────────────────

/** `backups.md` → Polling: 360 requests/hour of a shared 1000/hour budget. Do not shorten. */
export const BACKUP_POLL_INTERVAL_MS = 10_000;

/** Still `queued` after this long → the server's job is probably not running. */
export const BACKUP_QUEUED_NOTICE_MS = 5 * 60_000;

/** The server fails a `queued` run older than this on the next POST, so the button reopens. */
export const BACKUP_QUEUED_STALE_MS = 30 * 60_000;

// ─── Copy ────────────────────────────────────────────────────────────────────

export const BACKUPS_HEADING = "Database backups";

export const BACKUPS_LEAD =
  "A copy of the database is written on the server. It can't be downloaded here. A separate nightly backup of the database and media runs on the host and isn't shown on this screen.";

export const BACKUPS_REFUSAL_TITLE =
  "Only the store owner can manage database backups.";

export const BACKUPS_REFUSAL_BODY =
  "Backups are limited to the superadmin tier. If a backup is needed, ask the store owner to start one here.";

export const BACKUP_NOT_RUNNING_NOTICE =
  "The backup job on the server doesn't seem to be running — ask whoever runs the server to check the backup timer.";

export const BACKUP_WAITING_NOTICE =
  "Queued. The server's backup job picks it up within about a minute. Keep this screen open to see the result.";

export const BACKUP_FILE_REMOVED = "Removed from the server";

export const BACKUP_DELETED_ACCOUNT = "Deleted account";

export const BACKUP_QUEUED_MESSAGE = "Backup queued.";

export const BACKUP_IN_PROGRESS_MESSAGE =
  "A backup is already in progress. Following it now.";

// ─── Tones ───────────────────────────────────────────────────────────────────

/**
 * **ink** = something is in flight and needs watching; **gray** = settled;
 * **red** = bad news. A failed backup is the one red in this module.
 */
export const BACKUP_STATUS_TONES: StatusToneMap<BackupRunStatus> = {
  queued: {
    label: "Queued",
    color: "ink",
    description: "Waiting for the server's backup job to pick it up.",
  },
  running: {
    label: "Running",
    color: "ink",
    description: "The server is writing the dump.",
  },
  succeeded: {
    label: "Succeeded",
    color: "gray",
    description: "The dump is on the server.",
  },
  failed: {
    label: "Failed",
    color: "red",
    description: "No usable dump was written.",
  },
};

// ─── Failure follow-up ───────────────────────────────────────────────────────

const TELL_OPERATOR = "Tell whoever runs the server.";
const NO_PORTAL_REMEDY =
  "A server-side condition — nothing to change here. Tell whoever runs the server.";

/**
 * The follow-up under a failed run's sentence. Branches on `error_code`, never
 * on the `error` text. Three codes are named in the flows as "tell the
 * operator"; the other four have no portal remedy either.
 */
export function backupFailureHint(code: BackupFailureCode): string {
  switch (code) {
    case "dump_failed":
    case "pg_dump_missing":
    case "never_started":
      return TELL_OPERATOR;
    case "":
      return "";
    default:
      return NO_PORTAL_REMEDY;
  }
}

// ─── Reading a failure ───────────────────────────────────────────────────────

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
}

/** `error.code` from a rejection, or `undefined` when there is no envelope. */
export function backupsErrorCode(error: unknown): string | undefined {
  return (error as ApiErrorShape | null | undefined)?.response?.data?.error
    ?.code;
}

/** HTTP status of a rejection, or `undefined` for a network failure. */
export function backupsErrorStatus(error: unknown): number | undefined {
  return (error as ApiErrorShape | null | undefined)?.response?.status;
}

/**
 * The open run's id from a `409 BACKUPS_RUN_IN_PROGRESS` — `details.run` is a
 * one-element array (`backups.md` → Deviations).
 */
export function backupsConflictRunId(error: unknown): string | undefined {
  const details = (error as ApiErrorShape | null | undefined)?.response?.data
    ?.error?.details;
  const run = details?.run;
  const first = Array.isArray(run) ? (run as unknown[])[0] : undefined;
  return typeof first === "string" ? first : undefined;
}
