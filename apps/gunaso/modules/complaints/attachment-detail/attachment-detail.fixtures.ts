import { findSeedComplaint, seedPersonName } from "@/lib/fixtures";

import type {
  AccessEvent,
  AttachmentIntegrity,
  AttachmentRecord,
  AttachmentUsageEntry,
} from "./attachment-detail.types";

/**
 * Dummy data for the attachment detail page.
 *
 * Four files, chosen to cover every safety state the page has to render
 * without editing code — see the block comment on each below. Every complaint
 * they hang off is a real row in the shared seed, so the breadcrumb's link
 * back to `/complaints/{id}/attachments` always resolves.
 *
 * Delete this file when `/api/v1/attachments/attachments/{id}/` and its three
 * companion endpoints are wired; `attachment-detail.api.ts` is the only
 * importer.
 */

export class AttachmentNotFoundError extends Error {
  constructor(id: string) {
    super(`No attachment with the id ${id}.`);
    this.name = "AttachmentNotFoundError";
  }
}

interface AttachmentFixture {
  record: AttachmentRecord;
  integrity: AttachmentIntegrity;
  events: AccessEvent[];
}

const rShrestha = seedPersonName("r.shrestha");
const bThapa = seedPersonName("b.thapa");

/**
 * `att-001` — **held, pending inspection.**
 *
 * The state the wireframe walks through: nothing wrong with the upload, but
 * no scanner is configured, so nothing clears itself and every consumer is
 * blocked until a person decides. `isSafe`, `isPreviewable` and
 * `isDownloadable` are all false; so is `isCertifiedClean`, for the ordinary
 * reason that no verdict has been recorded at all.
 */
function heldFixture(): AttachmentFixture {
  const complaint = findSeedComplaint("cmp-001");
  return {
    record: {
      id: "att-001",
      complaintId: "cmp-001",
      complaintPublicId: complaint?.publicId ?? null,
      filename: "ward-office-letter.pdf",
      sizeBytes: "1468006",
      uploadedAtLabel: "today, 11:04",
      uploadedBy: rShrestha,
      isArchived: false,
      archivedAtLabel: null,
      archivedBy: null,
      isCertifiedClean: false,
      isSafe: false,
      isPreviewable: false,
      isDownloadable: false,
    },
    integrity: {
      scanVerdict: "pending",
      detectedType: "application/pdf",
      declaredType: "application/pdf",
      checksum: "3f9c1a7ecb824de6f0518b6c92d4a71e",
      verdictNote: null,
    },
    events: [
      {
        id: "evt-held-1",
        whenLabel: "11:04",
        event: "upload",
        by: rShrestha,
        detail: "staff upload · 1.4 MB",
      },
      {
        id: "evt-held-2",
        whenLabel: "11:04",
        event: "link_created",
        by: "system",
        detail: "to this complaint",
      },
      {
        id: "evt-held-3",
        whenLabel: "11:04",
        event: "quarantine_opened",
        by: "system",
        detail: "reason: pending scan",
      },
    ],
  };
}

/**
 * `att-002` — **certified clean.**
 *
 * The straightforward case: a verdict was recorded, it was clean, and both
 * safety questions answer the same way. Included so the "two different
 * questions" rule is visibly true in the *ordinary* case too, not only the
 * released-over-infected one below.
 */
function cleanFixture(): AttachmentFixture {
  const complaint = findSeedComplaint("cmp-004");
  return {
    record: {
      id: "att-002",
      complaintId: "cmp-004",
      complaintPublicId: complaint?.publicId ?? null,
      filename: "streetlight-photo.jpg",
      sizeBytes: "612440",
      uploadedAtLabel: "yesterday, 15:22",
      uploadedBy: rShrestha,
      isArchived: false,
      archivedAtLabel: null,
      archivedBy: null,
      isCertifiedClean: true,
      isSafe: true,
      isPreviewable: true,
      isDownloadable: true,
    },
    integrity: {
      scanVerdict: "clean",
      detectedType: "image/jpeg",
      declaredType: "image/jpeg",
      checksum: "a11c4409f7de23b6019acb5d4f0e88aa",
      verdictNote: null,
    },
    events: [
      {
        id: "evt-clean-1",
        whenLabel: "15:22",
        event: "upload",
        by: rShrestha,
        detail: "staff upload · 598 KB",
      },
      {
        id: "evt-clean-2",
        whenLabel: "15:22",
        event: "link_created",
        by: "system",
        detail: "to this complaint",
      },
      {
        id: "evt-clean-3",
        whenLabel: "15:24",
        event: "preview",
        by: rShrestha,
        detail: "opened in browser",
      },
      {
        id: "evt-clean-4",
        whenLabel: "09:10",
        event: "download",
        by: bThapa,
        detail: "saved for forwarding packet",
      },
    ],
  };
}

/**
 * `att-003` — **released over an infected verdict.**
 *
 * The fixture the behavioural rule exists to protect against a wrong render
 * of. The scanner (a person, standing in for one) found this file infected;
 * an administrator released it anyway because the ward office letter it
 * describes was needed as evidence. `isCertifiedClean` stays **false** —
 * the infected finding is not erased by the release — while `isSafe`,
 * `isPreviewable` and `isDownloadable` are **true**, because that is what
 * "released" means. A page that badges this "clean" or blocks its download
 * has the fields backwards.
 */
function releasedOverInfectedFixture(): AttachmentFixture {
  const complaint = findSeedComplaint("cmp-007");
  return {
    record: {
      id: "att-003",
      complaintId: "cmp-007",
      complaintPublicId: complaint?.publicId ?? null,
      filename: "boundary-wall-report.pdf",
      sizeBytes: "2201884",
      uploadedAtLabel: "3 days ago, 09:41",
      uploadedBy: rShrestha,
      isArchived: false,
      archivedAtLabel: null,
      archivedBy: null,
      isCertifiedClean: false,
      isSafe: true,
      isPreviewable: true,
      isDownloadable: true,
    },
    integrity: {
      scanVerdict: "released_over_infected",
      detectedType: "application/pdf",
      declaredType: "application/pdf",
      checksum: "9e02b7ac41fd0398e6c1a2f0b7dd55c3",
      verdictNote:
        "Released by an administrator over an infected verdict — needed as evidence for the boundary-wall claim. The infected finding stands; only the hold was lifted.",
    },
    events: [
      {
        id: "evt-rel-1",
        whenLabel: "09:41",
        event: "upload",
        by: rShrestha,
        detail: "staff upload · 2.1 MB",
      },
      {
        id: "evt-rel-2",
        whenLabel: "09:41",
        event: "link_created",
        by: "system",
        detail: "to this complaint",
      },
      {
        id: "evt-rel-3",
        whenLabel: "09:41",
        event: "quarantine_opened",
        by: "system",
        detail: "reason: pending scan",
      },
      {
        id: "evt-rel-4",
        whenLabel: "10:15",
        event: "released_over_infected",
        by: bThapa,
        detail: "verdict: infected — released as evidence, reason on file",
      },
      {
        id: "evt-rel-5",
        whenLabel: "10:20",
        event: "download_failed",
        by: rShrestha,
        detail: "connection dropped at 40% — the token was spent regardless",
      },
    ],
  };
}

/**
 * `att-004` — **archived.**
 *
 * Archived and held are both real, distinct states: this file was clean and
 * usable, and an administrator archived it anyway. The bytes are kept — this
 * page must never say otherwise — but every action is unavailable, same as a
 * held file, for an entirely different reason.
 */
function archivedFixture(): AttachmentFixture {
  const complaint = findSeedComplaint("cmp-005");
  return {
    record: {
      id: "att-004",
      complaintId: "cmp-005",
      complaintPublicId: complaint?.publicId ?? null,
      filename: "ambulance-fee-receipt.jpg",
      sizeBytes: "845112",
      uploadedAtLabel: "2083-04-02, 08:15",
      uploadedBy: rShrestha,
      isArchived: true,
      archivedAtLabel: "2083-04-19, 14:02",
      archivedBy: bThapa,
      isCertifiedClean: true,
      isSafe: true,
      isPreviewable: false,
      isDownloadable: false,
    },
    integrity: {
      scanVerdict: "clean",
      detectedType: "image/jpeg",
      declaredType: "image/jpeg",
      checksum: "6b3fa02c9d18e77401f5b3c8a9e2d604",
      verdictNote: null,
    },
    events: [
      {
        id: "evt-arc-1",
        whenLabel: "08:15",
        event: "upload",
        by: rShrestha,
        detail: "staff upload · 825 KB",
      },
      {
        id: "evt-arc-2",
        whenLabel: "08:16",
        event: "link_created",
        by: "system",
        detail: "to this complaint",
      },
      {
        id: "evt-arc-3",
        whenLabel: "14:02",
        event: "archived",
        by: bThapa,
        detail: "reason: superseded by the official receipt on file",
      },
    ],
  };
}

/**
 * Keyed by the ids the *lists* mint — `att-001`… — not by a scheme of this
 * module's own.
 *
 * The attachments tab and the scanning queue both link here by file id. If
 * those ids and these keys disagree, every row in both lists opens a 404, and
 * nothing type-checks it: this is a runtime contract between three modules that
 * only a walk of the flow catches. The list owns the file set; this module
 * resolves what the list minted.
 */
const FIXTURES: Record<string, () => AttachmentFixture> = {
  "att-001": heldFixture,
  "att-002": cleanFixture,
  "att-003": releasedOverInfectedFixture,
  "att-004": archivedFixture,
};

/**
 * The remaining files on the featured complaint are all held pending
 * inspection — the ordinary case, and the one this deployment produces for
 * every upload. They resolve to the held fixture with their own id and
 * filename so the queue's rows all open.
 */
const HELD_FILENAMES: Record<string, string> = {
  "att-005": "inspection-photo-1.jpg",
  "att-006": "inspection-photo-2.jpg",
  "att-007": "site-plan.pdf",
  "att-008": "utility-bill-scan.png",
  "att-009": "followup-notes.docx",
};

function getFixture(id: string): AttachmentFixture {
  const build = FIXTURES[id];
  if (build) return build();

  const filename = HELD_FILENAMES[id];
  if (!filename) throw new AttachmentNotFoundError(id);

  const held = heldFixture();
  return {
    ...held,
    record: { ...held.record, id, filename },
  };
}

export function getAttachmentFixture(id: string): AttachmentRecord {
  return getFixture(id).record;
}

export function getAttachmentIntegrityFixture(id: string): AttachmentIntegrity {
  return getFixture(id).integrity;
}

export function getAccessEventsFixture(id: string): AccessEvent[] {
  return getFixture(id).events;
}

export function archiveAttachmentFixture(id: string): AttachmentRecord {
  const current = getFixture(id).record;
  return {
    ...current,
    isArchived: true,
    archivedAtLabel: "just now",
    archivedBy: bThapa,
    isPreviewable: false,
    isDownloadable: false,
  };
}

/**
 * `/attachment-usage/` is keyed by complaint (see `AttachmentUsageEntry`), so
 * this returns one entry per attachment on the given complaint. Only
 * `att-002` is wired up to a second complaint here, to demonstrate the
 * shared-evidence case the "Where else this file is used" action exists for.
 */
export function getAttachmentUsageFixture(
  complaintId: string,
): AttachmentUsageEntry[] {
  if (complaintId === "cmp-004") {
    const other = findSeedComplaint("cmp-011");
    return [
      {
        attachmentId: "att-002",
        usedInComplaints: other
          ? [
              {
                complaintId: other.id,
                complaintPublicId: other.publicId,
                label: `${other.publicId ?? "Draft"} · ${other.title}`,
              },
            ]
          : [],
      },
    ];
  }

  const attachmentId = Object.entries(FIXTURES).find(
    ([, build]) => build().record.complaintId === complaintId,
  )?.[0];

  return attachmentId ? [{ attachmentId, usedInComplaints: [] }] : [];
}
