import { ACCESS_EVENT_LABELS } from "./attachment-detail.constants";
import type { AccessEvent, AttachmentRecord } from "./attachment-detail.types";

/**
 * Parses the API's string byte count into a number.
 *
 * `sizeBytes` arrives as a string (see `AttachmentRecord.sizeBytes`) so a
 * large file's exact size survives the JSON round-trip. `Number()` rather
 * than `parseInt` — the API never sends a unit suffix, and `parseInt` would
 * silently accept and mis-parse one if it ever did.
 */
export function parseByteSize(sizeBytes: string): number {
  const parsed = Number(sizeBytes);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** `1468006` → `"1.4 MB"`. */
export function formatByteSize(sizeBytes: string): string {
  const bytes = parseByteSize(sizeBytes);
  if (bytes <= 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const label = unitIndex === 0 ? String(value) : value.toFixed(1);
  return `${label} ${units[unitIndex]}`;
}

/** Full hex digest → `"3f9c…a71e"`, so the panel shows a checksum, not a wall of hex. */
export function formatChecksum(checksum: string): string {
  if (checksum.length <= 9) return checksum;
  return `${checksum.slice(0, 4)}…${checksum.slice(-4)}`;
}

/**
 * The viewer's blocking condition.
 *
 * Deliberately reads `isSafe`, never `isCertifiedClean` — a file released
 * over an infected verdict is unsafe-to-call-clean but perfectly safe to
 * open, and the viewer cares about the latter question.
 */
export function isHeld(attachment: AttachmentRecord): boolean {
  return !attachment.isSafe && !attachment.isArchived;
}

/**
 * Projects the access log into `AppendOnlyTrail`'s `TrailEntry` shape.
 *
 * Native order preserved — the API returns events oldest-first and this maps
 * one-to-one, never sorting. See `AppendOnlyTrail`'s own doc on why sorting a
 * trail here would be silently wrong for at least one of its callers.
 */
export function toTrailEntries(events: AccessEvent[]): {
  id: string;
  timestamp: string;
  summary: string;
  actor: string;
  detail: string;
}[] {
  return events.map((event) => ({
    id: event.id,
    timestamp: event.whenLabel,
    summary: ACCESS_EVENT_LABELS[event.event],
    actor: event.by,
    detail: event.detail,
  }));
}
