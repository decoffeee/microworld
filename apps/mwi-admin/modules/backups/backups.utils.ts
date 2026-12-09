import {
  BACKUP_QUEUED_NOTICE_MS,
  BACKUP_QUEUED_STALE_MS,
} from "./backups.constants";
import type { BackupRun, BackupRunStatus } from "./backups.types";

/** Open = `queued` or `running`. At most one run is open, and it is the newest. */
export function isOpenStatus(status: BackupRunStatus): boolean {
  return status === "queued" || status === "running";
}

/** Milliseconds from an ISO instant to `now`; `0` when the instant is absent or unparseable. */
export function msSince(iso: string | null, now: number): number {
  if (!iso) return 0;
  const then = Date.parse(iso);
  return Number.isNaN(then) ? 0 : Math.max(0, now - then);
}

/** Still `queued` past the 5-minute mark — the derived "job not running" signal. */
export function isQueuedTooLong(run: BackupRun, now: number): boolean {
  return (
    run.status === "queued" &&
    msSince(run.requested_at, now) > BACKUP_QUEUED_NOTICE_MS
  );
}

/** A `queued` run old enough that the next POST fails it and queues a fresh one. */
export function isQueuedStale(run: BackupRun, now: number): boolean {
  return (
    run.status === "queued" &&
    msSince(run.requested_at, now) > BACKUP_QUEUED_STALE_MS
  );
}

/** The button rule: blocked while the newest run is open, unless that run is stale. */
export function canStartBackup(run: BackupRun | null, now: number): boolean {
  if (!run || !isOpenStatus(run.status)) return true;
  return isQueuedStale(run, now);
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** `1536` → `"1.5 KB"`. `null` is "—", never "0 B". */
export function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes < 0) return "—";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${BYTE_UNITS[unit]}`;
}

/** Whole seconds → `"45 s"`, `"3 min 5 s"`, `"1 h 30 min"`. `null` is "—". */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds < 0) return "—";
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    const rest = seconds % 60;
    return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
  }
  const hours = Math.floor(minutes / 60);
  const restMinutes = minutes % 60;
  return restMinutes === 0 ? `${hours} h` : `${hours} h ${restMinutes} min`;
}

/** Elapsed time in the same words, from milliseconds. */
export function formatElapsed(ms: number): string {
  return formatDuration(Math.floor(ms / 1000));
}

/** The first 12 characters of a checksum — enough to scan, the copy button has the rest. */
export function shortHash(sha256: string): string {
  return sha256.slice(0, 12);
}
