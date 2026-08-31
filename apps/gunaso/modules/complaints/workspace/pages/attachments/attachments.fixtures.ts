import { SEED_ACTOR, seedPersonName } from "@/lib/fixtures";

import {
  AttachmentUploadError,
  type Attachment,
  type AttachmentPolicy,
} from "./attachments.types";

/**
 * Dummy data for the Attachments tab.
 *
 * **Only `attachments.api.ts` may import from here** — the same rule
 * `@/lib/fixtures`'s own header states. Delete this file, and swap the
 * bodies in `attachments.api.ts` for real requests, when the backend lands.
 *
 * Two complaints are seeded. `cmp-010` carries three files, one in each of the
 * states that changes what an operator may do with it. `cmp-001` carries the
 * four rows the requirements name plus five filler files, nine in total.
 *
 * **Both counts are duplicated in `ATTACHMENT_COUNTS` in
 * `workspace.fixtures.ts`**, which is what the tab badge reads. Seed a file
 * here without updating that map and the badge will contradict the list.
 */

const TODAY = { bs: "2083-04-24", ad: "2026-08-08" };
const R_SHRESTHA = SEED_ACTOR.displayName; // "R. Shrestha"

const COMPLAINT_ID = "cmp-001";

const ATTACHMENTS: Attachment[] = [
  // ── cmp-010, the worked example ────────────────────────────────────────
  // Three files, one in each of the states that changes what an operator can
  // do: cleared and usable, still in quarantine, and held. Deliberately no
  // archived row — this complaint is young, and nothing has been filed away
  // yet.
  {
    id: "att-010-1",
    complaintId: "cmp-010",
    originalFilename: "स्वास्थ्य-चौकी-सूचना.jpg",
    sizeBytes: 1_887_436, // 1.8 MB
    mimeType: "image/jpeg",
    status: "available",
    uploadedAt: { bs: "2083-04-22", ad: "2026-08-06" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: true,
    isDownloadable: true,
    isCertifiedClean: true,
    isSafe: true,
  },
  {
    id: "att-010-2",
    complaintId: "cmp-010",
    originalFilename: "call-log-2083-04-22.pdf",
    sizeBytes: 212_992, // 208 KB
    mimeType: "application/pdf",
    status: "awaiting_inspection",
    uploadedAt: { bs: "2083-04-22", ad: "2026-08-06" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  {
    id: "att-010-3",
    complaintId: "cmp-010",
    originalFilename: "opening-hours-notice.png",
    sizeBytes: 743_424, // 726 KB
    mimeType: "image/png",
    status: "held",
    uploadedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    uploadedByName: seedPersonName("b.thapa"),
    isPreviewable: true,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },

  // ── cmp-001, the featured complaint ────────────────────────────────────
  // 1 — awaiting inspection. Every upload starts exactly here.
  {
    id: "att-001",
    complaintId: COMPLAINT_ID,
    originalFilename: "ward-office-letter.pdf",
    sizeBytes: 1_468_006, // 1.4 MB
    mimeType: "application/pdf",
    status: "awaiting_inspection",
    uploadedAt: TODAY,
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  // 2 — scanned clean. The filename is Devanagari, shown exactly as
  // uploaded — never the server's ASCII storage key.
  {
    id: "att-002",
    complaintId: COMPLAINT_ID,
    originalFilename: "तस्बिर-पाइप.jpg",
    sizeBytes: 2_936_013, // 2.8 MB
    mimeType: "image/jpeg",
    status: "available",
    uploadedAt: { bs: "2083-04-20", ad: "2026-08-04" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: true,
    isDownloadable: true,
    isCertifiedClean: true,
    isSafe: true,
  },
  // 3 — released over an infected verdict. Usable, but the badge must never
  // say "clean". Also not previewable — a spreadsheet never renders inline,
  // which is a format fact independent of the verdict.
  {
    id: "att-003",
    complaintId: COMPLAINT_ID,
    originalFilename: "meter-reading.xlsx",
    sizeBytes: 655_360, // 640 KB
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    status: "available",
    uploadedAt: { bs: "2083-04-18", ad: "2026-08-02" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: true,
    isCertifiedClean: false,
    isSafe: true,
  },
  // 4 — archived. A filing decision, not a safety one: still downloadable.
  {
    id: "att-004",
    complaintId: COMPLAINT_ID,
    originalFilename: "site-notes.txt",
    sizeBytes: 4_096, // 4 KB
    mimeType: "text/plain",
    status: "archived",
    uploadedAt: { bs: "2083-04-10", ad: "2026-07-25" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: true,
    isCertifiedClean: true,
    isSafe: true,
  },
  // 5–9 — filler so the complaint's total reaches nine, mixing the two
  // quarantine sub-states (still waiting vs. a hold an administrator upheld)
  // so the list reads as a real backlog rather than four curated rows.
  {
    id: "att-005",
    complaintId: COMPLAINT_ID,
    originalFilename: "inspection-photo-1.jpg",
    sizeBytes: 6_291_456, // 6.0 MB
    mimeType: "image/jpeg",
    status: "awaiting_inspection",
    uploadedAt: { bs: "2083-04-24", ad: "2026-08-08" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  {
    id: "att-006",
    complaintId: COMPLAINT_ID,
    originalFilename: "inspection-photo-2.jpg",
    sizeBytes: 5_767_168, // 5.5 MB
    mimeType: "image/jpeg",
    status: "awaiting_inspection",
    uploadedAt: { bs: "2083-04-23", ad: "2026-08-07" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  {
    id: "att-007",
    complaintId: COMPLAINT_ID,
    originalFilename: "site-plan.pdf",
    sizeBytes: 5_242_880, // 5.0 MB
    mimeType: "application/pdf",
    status: "held",
    uploadedAt: { bs: "2083-04-15", ad: "2026-07-30" },
    uploadedByName: seedPersonName("s.gurung"),
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  {
    id: "att-008",
    complaintId: COMPLAINT_ID,
    originalFilename: "utility-bill-scan.png",
    sizeBytes: 5_242_880, // 5.0 MB
    mimeType: "image/png",
    status: "awaiting_inspection",
    uploadedAt: { bs: "2083-04-22", ad: "2026-08-06" },
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
  {
    id: "att-009",
    complaintId: COMPLAINT_ID,
    originalFilename: "followup-notes.docx",
    sizeBytes: 5_096_520, // ~4.86 MB
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    status: "held",
    uploadedAt: { bs: "2083-04-12", ad: "2026-07-27" },
    uploadedByName: seedPersonName("b.thapa"),
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  },
];

/**
 * 50 MB total, 20 files, 10 MB per file, matching the wireframe. Every
 * number is a string on purpose — see `attachments.types.ts`.
 */
const POLICY: AttachmentPolicy = {
  allowedExtensions: [
    "pdf",
    "jpg",
    "png",
    "gif",
    "tif",
    "webp",
    "txt",
    "csv",
    "docx",
    "xlsx",
    "pptx",
  ],
  maxFileSizeBytes: "10485760",
  maxTotalBytesPerComplaint: "52428800",
  maxFilesPerComplaint: "20",
  version: "1",
};

export function listAttachmentsFixture(complaintId: string): Attachment[] {
  return ATTACHMENTS.filter((a) => a.complaintId === complaintId);
}

export function getAttachmentPolicyFixture(): AttachmentPolicy {
  return POLICY;
}

/**
 * The one-at-a-time upload path, validated against the same live policy the
 * quota header reads — never a second, hard-coded copy of these limits.
 *
 * Every accepted upload lands `awaiting_inspection`, unsafe, unpreviewable
 * and undownloadable. There is no scanner wired into this fixture (or the
 * real deployment) — the file only moves once an administrator records a
 * verdict, which is a different surface (`gunaso-admin`, UC-020) than this
 * one.
 */
export function uploadAttachmentFixture(
  complaintId: string,
  file: File,
): Attachment {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (extension === "exe" || extension === "bat" || extension === "sh") {
    throw new AttachmentUploadError(
      "EXTENSION_PROHIBITED",
      "Executable files are never accepted.",
    );
  }

  if (!POLICY.allowedExtensions.includes(extension)) {
    throw new AttachmentUploadError(
      "NOT_ON_ALLOWLIST",
      "That file type isn't on the allowed list.",
    );
  }

  const maxFileBytes = Number(POLICY.maxFileSizeBytes);
  if (file.size > maxFileBytes) {
    const used = ATTACHMENTS.filter(
      (a) => a.complaintId === complaintId,
    ).reduce((sum, a) => sum + a.sizeBytes, 0);
    const maxTotal = Number(POLICY.maxTotalBytesPerComplaint);
    throw new AttachmentUploadError(
      "COMPLAINT_QUOTA_EXCEEDED",
      "That file is larger than the single-file limit.",
      String(Math.max(maxTotal - used, 0)),
    );
  }

  const existing = ATTACHMENTS.filter((a) => a.complaintId === complaintId);
  const usedBytes = existing.reduce((sum, a) => sum + a.sizeBytes, 0);
  const maxTotal = Number(POLICY.maxTotalBytesPerComplaint);
  const maxFiles = Number(POLICY.maxFilesPerComplaint);

  if (usedBytes + file.size > maxTotal || existing.length + 1 > maxFiles) {
    throw new AttachmentUploadError(
      "COMPLAINT_QUOTA_EXCEEDED",
      "This complaint is out of room.",
      String(Math.max(maxTotal - usedBytes, 0)),
    );
  }

  const created: Attachment = {
    id: `att-${Math.random().toString(36).slice(2, 10)}`,
    complaintId,
    originalFilename: file.name,
    sizeBytes: file.size,
    mimeType: file.type || "application/octet-stream",
    status: "awaiting_inspection",
    uploadedAt: TODAY,
    uploadedByName: R_SHRESTHA,
    isPreviewable: false,
    isDownloadable: false,
    isCertifiedClean: false,
    isSafe: false,
  };

  ATTACHMENTS.push(created);
  return created;
}

export function archiveAttachmentFixture(attachmentId: string): Attachment {
  const attachment = ATTACHMENTS.find((a) => a.id === attachmentId);
  if (!attachment) {
    throw new Error(`No attachment with the id ${attachmentId}.`);
  }
  attachment.status = "archived";
  return attachment;
}

export function mintAccessTokenFixture(intent: "preview" | "download"): {
  token: string;
  expiresInSeconds: number;
  singleUse: boolean;
} {
  return {
    token: `${intent}-${Math.random().toString(36).slice(2, 12)}`,
    expiresInSeconds: intent === "preview" ? 120 : 60,
    singleUse: intent === "download",
  };
}
