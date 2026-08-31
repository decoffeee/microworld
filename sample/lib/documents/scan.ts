"use client";

/**
 * The single place that decides what a file's availability *means*.
 *
 * A document upload returns `201` long before the bytes can be fetched. Images
 * are re-encoded on ingest and released immediately; everything else is
 * quarantined and scanned asynchronously. So the same upload screen has two
 * completely different outcomes depending on the file, and a UI that shows a
 * download button on a successful upload is wrong for every PDF.
 *
 * Three rules this module exists to enforce:
 *
 * 1. **Branch on `is_retrievable`, never on the `201`.** The server computes it
 *    from three conditions — released, clean, and bytes not purged — the third
 *    undocumented. Never recompute it from `release_state` + `scan_state`.
 * 2. **There is no completion signal.** No webhook, no event, no estimate. The
 *    only way to learn a verdict is to poll the document.
 * 3. **A stuck `pending` is indistinguishable from a slow one**, and nothing
 *    reports scanner health. So "checking this file" must survive being shown
 *    indefinitely and must NEVER decay into an error — the file is safe and
 *    quarantined; it needs an operator, not a retry.
 */

import { isSanitizableMimeType } from "./enums";
import type { DocumentVersion } from "./types";

/**
 * What a viewer should be told about a file's availability. Deliberately
 * coarser than the raw enums: the surfaces care about "can I download this,
 * and if not, is that a wait, a refusal, or a fault".
 */
export type FileAvailability =
  | "available" // bytes can be fetched now
  | "checking" // arrived, awaiting a verdict — unbounded, not an error
  | "blocked" // malware detected, or the release was revoked
  | "unscannable" // the scanner could not read it — NOT a pass
  | "withdrawn" // taken out of circulation; bytes no longer served
  | "gone" // disposed
  | "unknown"; // no version at all

export interface FileAvailabilityState {
  availability: FileAvailability;
  /** Short status words for a badge — never colour alone. */
  label: string;
  /** A sentence explaining what is happening and what, if anything, to do. */
  description: string;
  /** True while polling is worth continuing. */
  shouldPoll: boolean;
  /** True when a download control should be offered at all. */
  canDownload: boolean;
}

const STATES: Record<
  FileAvailability,
  Omit<FileAvailabilityState, "availability">
> = {
  available: {
    label: "Ready",
    description: "This file can be downloaded.",
    shouldPoll: false,
    canDownload: true,
  },
  checking: {
    label: "Checking",
    description:
      "The file has been stored and is being checked for malware. It can't be downloaded until that finishes. There's no set time for this.",
    shouldPoll: true,
    canDownload: false,
  },
  blocked: {
    label: "Blocked",
    description:
      "A security check flagged this file, so it can't be downloaded. Its record and history stay available.",
    shouldPoll: false,
    canDownload: false,
  },
  unscannable: {
    label: "Couldn't be checked",
    description:
      "The security check couldn't read this file, so it stays quarantined. This won't resolve on its own — an administrator needs to look at it.",
    shouldPoll: false,
    canDownload: false,
  },
  withdrawn: {
    label: "Withdrawn",
    description:
      "This document was taken out of circulation, so its file is no longer served. Its record, versions and history remain.",
    shouldPoll: false,
    canDownload: false,
  },
  gone: {
    label: "No longer stored",
    description:
      "This document has been disposed of. Its record, versions and history remain.",
    shouldPoll: false,
    canDownload: false,
  },
  unknown: {
    label: "No file",
    description: "This document has no stored file.",
    shouldPoll: false,
    canDownload: false,
  },
};

/**
 * Map a version to what the viewer should be told.
 *
 * Pass `documentStatus` when it is known: a disposed document reads as "no
 * longer stored" rather than "checking", which is what the raw version fields
 * alone would suggest once its bytes are purged.
 */
export function fileAvailability(
  version: DocumentVersion | null | undefined,
  documentStatus?: "active" | "withdrawn" | "disposed",
): FileAvailabilityState {
  const resolve = (availability: FileAvailability): FileAvailabilityState => ({
    availability,
    ...STATES[availability],
  });

  // Lifecycle first, and before `is_retrievable`, because the backend refuses a
  // withdrawn or disposed document *before* it ever consults that flag
  // (`documents/services.py:782`). A withdrawn document's version stays
  // released, clean and unpurged — so `is_retrievable` is still `true` — and
  // trusting it would put a Download button on a file the server answers 409 to.
  if (documentStatus === "disposed") return resolve("gone");
  if (documentStatus === "withdrawn") return resolve("withdrawn");
  if (!version) return resolve("unknown");

  // The server's own answer wins whenever it says yes.
  if (version.is_retrievable) return resolve("available");

  if (version.release_state === "rejected") return resolve("blocked");

  switch (version.scan_state) {
    case "infected":
      return resolve("blocked");
    case "unscannable":
      // Currently unreachable through this field. `record_scan_result` records
      // the finding and returns *before* assigning `scan_state`
      // (`documents/services.py:585-593`) — "an unscannable verdict changes no
      // state at all" — so a blob only ever holds pending/clean/infected, and a
      // file the scanner could not read stays `pending` indefinitely, landing
      // in `checking` below. The branch is kept because `unscannable` is a legal
      // verdict that does surface on the scan-findings endpoint, and because
      // the backend could start persisting it without warning.
      return resolve("unscannable");
    case "pending":
      return resolve("checking");
    case "clean":
      // Clean but not retrievable means either the version was never released
      // (shared bytes cleared under a different document) or the blob was
      // purged after disposal. The version DTO carries no status field, so
      // without `documentStatus` the two are indistinguishable here — which is
      // why callers should always pass it. Reading as "checking" is the safe
      // default: it never offers a download, and it never claims the file was
      // destroyed when it may simply be awaiting release.
      return resolve("checking");
    default:
      return resolve("unknown");
  }
}

/**
 * Poll interval, backing off as the wait lengthens. A fresh upload resolves in
 * seconds when the scanner is healthy, so the first checks are quick; beyond a
 * few minutes the answer is very likely "the scanner is not going to answer",
 * and continuing to hammer the endpoint helps nobody.
 *
 * It never returns `false` — polling slows to every two minutes and stays
 * there, because the state genuinely can resolve at any time once an operator
 * intervenes.
 */
export function scanPollInterval(elapsedMs: number): number {
  if (elapsedMs < 30_000) return 3_000;
  if (elapsedMs < 2 * 60_000) return 10_000;
  if (elapsedMs < 10 * 60_000) return 30_000;
  return 120_000;
}

/**
 * Whether a freshly uploaded file of this type will be downloadable straight
 * away. Lets an upload form set expectations *before* the request rather than
 * explaining the wait afterwards.
 *
 * **Advisory only.** The backend decides from libmagic's sniff of the actual
 * bytes (`documents/services.py:246`), not from what the browser reported — so
 * a `.jpg` with an empty `File.type` is predicted "will be checked" and
 * released immediately, and a PDF renamed `scan.jpg` is predicted "ready at
 * once" and then sits in Checking. Never gate a control on this; branch on
 * `fileAvailability()` once the server has answered.
 */
export function releasesImmediately(mimeType: string): boolean {
  return isSanitizableMimeType(mimeType);
}

/**
 * Human file size. Sizes here span a few KB to 100 MB, and the exact byte
 * count never matters to a reader.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}
