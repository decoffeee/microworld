import {
  findSeedComplaint,
  seedPersonName,
  SEED_COMPLAINTS,
} from "@/lib/fixtures";
import type { SeedComplaint } from "@/lib/fixtures";

import type { ComplainantIdentity, ComplaintRecord } from "./workspace.types";

/**
 * Dummy data for the complaint workspace.
 *
 * Projects the shared seed into the `ComplaintDetailSerializer` shape. Delete
 * this file when `/api/v1/complaints/{id}/` is wired; `workspace.api.ts` is the
 * only importer.
 */

/**
 * Names and contact details, keyed by complaint.
 *
 * Kept out of the seed because this is the one place in the app that holds
 * anything resembling a complainant's details, and it should be obvious where
 * it lives. Every confidential record's fields are nulled out below anyway,
 * exactly as the API would send them.
 */
const IDENTITY_DETAILS: Record<
  string,
  { fullName: string; phone: string; email: string; address: string }
> = {
  "cmp-002": {
    fullName: "Sita Maharjan",
    phone: "+977 9841 220 118",
    email: "sita.maharjan@example.com",
    address: "Ward 6, Kirtipur",
  },
  "cmp-004": {
    fullName: "Anil Basnet",
    phone: "+977 9803 771 042",
    email: "anil.basnet@example.com",
    address: "Kalimati, Kathmandu",
  },
  "cmp-007": {
    fullName: "Kamala Rai",
    phone: "+977 9852 010 993",
    email: "kamala.rai@example.com",
    address: "Ward 11, Kathmandu",
  },
  "cmp-009": {
    fullName: "Tek Bahadur Karki",
    phone: "+977 9741 306 288",
    email: "",
    address: "Ward 3, Bhaktapur",
  },
  "cmp-011": {
    fullName: "Prakash Tamang",
    phone: "+977 9818 442 570",
    email: "prakash.tamang@example.com",
    address: "Ward 6, Kirtipur",
  },
  "cmp-016": {
    fullName: "Radha Devi Chaudhary",
    phone: "+977 9807 118 234",
    email: "",
    address: "Ward 2, Chitwan",
  },
};

/** Files per complaint, so the tab badge and the Attachments tab agree. */
const ATTACHMENT_COUNTS: Record<string, number> = {
  "cmp-001": 9,
  "cmp-004": 2,
  "cmp-005": 1,
  "cmp-006": 3,
  "cmp-007": 4,
  "cmp-010": 3,
  "cmp-011": 1,
};

/**
 * Deterministic stand-in details for a volume complaint.
 *
 * Derived from the id so the same complaint shows the same person on every
 * read — a name that changed between two loads of one record would look like a
 * data bug rather than a fixture.
 */
function generatedIdentity(id: string): {
  fullName: string;
  phone: string;
  email: string;
  address: string;
} {
  const names = [
    "Sunita Adhikari",
    "Hari Prasad Poudel",
    "Mina Lama",
    "Dipak Bhandari",
    "Sarita K.C.",
    "Nabin Magar",
  ];
  const wards = ["Ward 4, Kathmandu", "Ward 9, Lalitpur", "Ward 2, Bhaktapur"];
  const n = Number(id.replace(/\D/g, "")) || 1;
  const name = names[n % names.length]!;

  return {
    fullName: name,
    phone: `+977 98${String(10_000_000 + n * 7919).slice(0, 8)}`,
    email: `${name.split(" ")[0]!.toLowerCase()}.${n}@example.com`,
    address: wards[n % wards.length]!,
  };
}

/**
 * Build the identity exactly as the API would.
 *
 * The three modes produce three genuinely different payloads, and the
 * difference is the whole point:
 *
 * - **anonymous** — nulls, `isRedacted: false`. There is nothing on file.
 * - **confidential** — nulls, `isRedacted: true`. There *is* something on file
 *   and this read is not allowed to see it. Administrators get the same nulls.
 * - **identified** — the real values, `isRedacted: false`.
 */
function buildIdentity(seed: SeedComplaint): ComplainantIdentity {
  const details = IDENTITY_DETAILS[seed.id];
  const base = {
    mode: seed.identityMode,
    recordedOnBehalfOf: null,
    relationshipToAffected: null,
    involvesVulnerablePerson: seed.id === "cmp-013",
    revealCount: 0,
    lastRevealedAt: null,
  };

  if (seed.identityMode === "identified") {
    // The sixteen hand-authored complaints carry real details above. The volume
    // rows get generated ones rather than falling through to nulls: an
    // `identified` complaint rendering "not recorded" for every field is the
    // one shape this screen must never show, because it reads exactly like the
    // redacted case the whole panel exists to distinguish.
    const resolved = details ?? generatedIdentity(seed.id);
    return {
      ...base,
      fullName: resolved.fullName,
      phone: resolved.phone,
      email: resolved.email || null,
      address: resolved.address,
      isRedacted: false,
    };
  }

  if (seed.identityMode === "confidential") {
    return {
      ...base,
      fullName: null,
      phone: null,
      email: null,
      address: null,
      isRedacted: true,
      // The featured complaint has been revealed twice, so the overview can
      // show that a reveal is a countable, recorded event rather than a silent
      // lookup.
      revealCount: seed.id === "cmp-001" ? 2 : 0,
      lastRevealedAt:
        seed.id === "cmp-001" ? { bs: "2083-04-19", ad: "2026-08-03" } : null,
    };
  }

  return {
    ...base,
    fullName: null,
    phone: null,
    email: null,
    address: null,
    isRedacted: false,
  };
}

function toRecord(seed: SeedComplaint): ComplaintRecord {
  const isClosed = seed.status === "closed";

  return {
    id: seed.id,
    publicId: seed.publicId,
    title: seed.title,
    status: seed.status,
    description: seed.description,
    staffSummary: seed.staffSummary,
    sourceChannel: seed.sourceChannel,
    sourceReference: seed.sourceReference,
    verificationNote: seed.verificationNote,
    identity: buildIdentity(seed),
    registeredAt: seed.registeredAt,
    registeredBy: seed.registeredBy ? seedPersonName(seed.registeredBy) : "",
    createdAt: seed.createdAt,
    createdBy: seedPersonName(seed.createdBy),
    closedAt: isClosed ? { bs: "2083-04-02", ad: "2026-07-17" } : null,
    closedBy: isClosed ? seedPersonName("b.thapa") : "",
    closureReason: isClosed
      ? "Collection route restored and the change published on the ward notice board."
      : "",
    reopenCount: seed.status === "reopened" ? 1 : 0,
    isRegistered: seed.publicId !== null,
    attachmentCount: ATTACHMENT_COUNTS[seed.id] ?? 0,
    classificationId: seed.classificationId,
    groupCode: seed.groupCode,
  };
}

export class ComplaintNotFoundError extends Error {
  constructor(id: string) {
    // Deliberately the same message a soft-deleted complaint would produce.
    // Deletion is never disclosed to staff — they get a 404, exactly as though
    // the record had never existed.
    super(`No complaint with the id ${id}.`);
    this.name = "ComplaintNotFoundError";
  }
}

export function getComplaintFixture(id: string): ComplaintRecord {
  const seed = findSeedComplaint(id);
  if (!seed) throw new ComplaintNotFoundError(id);
  return toRecord(seed);
}

export function listComplaintRecordsFixture(): ComplaintRecord[] {
  return SEED_COMPLAINTS.map(toRecord);
}

export function updateStaffSummaryFixture(
  id: string,
  summary: string,
): ComplaintRecord {
  return { ...getComplaintFixture(id), staffSummary: summary };
}

export function changeStatusFixture(
  id: string,
  to: ComplaintRecord["status"],
): ComplaintRecord {
  return { ...getComplaintFixture(id), status: to };
}
