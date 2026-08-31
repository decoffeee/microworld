import { findSeedComplaint } from "@/lib/fixtures";

import type {
  ScanQueueFile,
  ScanQueueListParams,
  ScanQueueListResult,
} from "./scanning-queue.types";

/**
 * Dummy scan-queue data. **Delete this file when the endpoint lands** — see
 * `scanning-queue.api.ts`.
 *
 * Projected from the shared seed's complaints, not invented (CLAUDE.md →
 * fixtures): every row borrows its complaint id, public id, and a plausible
 * upload lag from `SEED_COMPLAINTS`, and adds only what the seed does not
 * model — attachments. Spread across three complaints (`cmp-001`, `cmp-006`,
 * `cmp-007`) rather than one, because a real scan queue is never one
 * complaint's backlog.
 *
 * Mixed extensions on purpose (pdf, jpg, xlsx, txt, docx) and at least two
 * Devanagari filenames — this column must render the file's actual name,
 * scripts included, not a transliteration.
 */

interface SeedRow {
  complaintId: string;
  originalFilename: string;
  /** Days since upload — also becomes `waitingDays`. */
  waitingDays: number;
  sizeBytes: string;
}

const SEED_ROWS: SeedRow[] = [
  // cmp-001 — Ward 6 water supply. Four files: the tanker photo evidence, a
  // scanned letter, a spreadsheet of readings, and a Devanagari-named photo,
  // exactly as a field officer's phone would have named it.
  {
    complaintId: "cmp-001",
    originalFilename: "ward-office-letter.pdf",
    waitingDays: 0,
    sizeBytes: "482114",
  },
  {
    complaintId: "cmp-001",
    originalFilename: "तस्बिर-पाइप.jpg",
    waitingDays: 1,
    sizeBytes: "3184220",
  },
  {
    complaintId: "cmp-001",
    originalFilename: "tanker-log-readings.xlsx",
    waitingDays: 2,
    sizeBytes: "58932",
  },
  {
    complaintId: "cmp-001",
    originalFilename: "site-visit-notes.docx",
    waitingDays: 1,
    sizeBytes: "27650",
  },
  // cmp-006 — land revenue unofficial fee. Three files: the disputed receipt,
  // a plain-text transcript of the reporting call, and a photo.
  {
    complaintId: "cmp-006",
    originalFilename: "receipt-scan.jpg",
    waitingDays: 0,
    sizeBytes: "1240880",
  },
  {
    complaintId: "cmp-006",
    originalFilename: "call-transcript.txt",
    waitingDays: 0,
    sizeBytes: "4108",
  },
  {
    complaintId: "cmp-006",
    originalFilename: "कार्यालय-सूचना.pdf",
    waitingDays: 2,
    sizeBytes: "915440",
  },
  // cmp-007 — school boundary wall. Two files: the district education
  // office's photographs, supplied as a single archive-style PDF, and a
  // follow-up report.
  {
    complaintId: "cmp-007",
    originalFilename: "wall-collapse-photos.pdf",
    waitingDays: 1,
    sizeBytes: "6104332",
  },
  {
    complaintId: "cmp-007",
    originalFilename: "repair-report.docx",
    waitingDays: 0,
    sizeBytes: "39210",
  },
];

/**
 * Shifts a Gregorian `YYYY-MM-DD` back by `days`. The seed's own dates are
 * static, so a file "uploaded" after registration needs its own arithmetic
 * rather than reusing `registeredAt` verbatim.
 */
function daysAgoFrom(dateAd: string, days: number): string {
  const date = new Date(`${dateAd}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/**
 * A minimal AD → BS approximation for fixture purposes only — offsetting the
 * seed complaint's own `registeredAt.bs` by the same day delta. This is not a
 * calendar conversion (see `BsDate`'s doc comment on why the app never does
 * one) — it only holds because the fixture never crosses a BS month boundary
 * in the small windows used here. A real endpoint sends both strings
 * pre-computed and this function has no equivalent in production code.
 */
function shiftBsDay(dateBs: string, days: number): string {
  const [year = 0, month = 1, day = 1] = dateBs.split("-").map(Number);
  const shifted = day - days;
  return `${year}-${String(month).padStart(2, "0")}-${String(shifted).padStart(2, "0")}`;
}

const ROWS: ScanQueueFile[] = SEED_ROWS.map((seedRow, index): ScanQueueFile => {
  const complaint = findSeedComplaint(seedRow.complaintId);
  if (!complaint || !complaint.publicId || !complaint.registeredAt) {
    // A queue file can only exist on a complaint that was actually
    // registered — the fixture set above is hand-picked to satisfy that, so
    // reaching here is a fixture bug, not a runtime case to design a UI for.
    throw new Error(
      `scanning-queue fixture references an unregistered or missing complaint: ${seedRow.complaintId}`,
    );
  }

  return {
    id: `att-${String(index + 1).padStart(3, "0")}`,
    originalFilename: seedRow.originalFilename,
    complaintId: complaint.id,
    complaintPublicId: complaint.publicId,
    uploadedAtAd: daysAgoFrom(complaint.registeredAt.ad, seedRow.waitingDays),
    uploadedAtBs: shiftBsDay(complaint.registeredAt.bs, seedRow.waitingDays),
    waitingDays: seedRow.waitingDays,
    status: "pending",
    // Every file in this queue is held pending an administrator's verdict —
    // see the type's doc comment for why these are real booleans and not a
    // derivation of `status` at the call site.
    isSafe: false,
    isCertifiedClean: false,
    sizeBytes: seedRow.sizeBytes,
  };
})
  // Oldest first — the same "what has waited longest" ordering the other
  // queues use, so a file held for days does not get lost under same-day
  // uploads.
  .sort((a, b) => b.waitingDays - a.waitingDays);

/**
 * Stands in for the endpoint: search, then page — in that order, which is the
 * order the server will do it in.
 */
export function listScanQueueFixture(
  params: ScanQueueListParams,
): ScanQueueListResult {
  const query = params.search.trim().toLowerCase();

  const filtered = query
    ? ROWS.filter(
        (row) =>
          row.originalFilename.toLowerCase().includes(query) ||
          row.complaintPublicId.toLowerCase().includes(query),
      )
    : ROWS;

  const start = (params.page - 1) * params.pageSize;
  return {
    rows: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}
