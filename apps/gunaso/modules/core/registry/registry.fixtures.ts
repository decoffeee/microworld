import {
  PUBLIC_ID_ALPHABET,
  SEED_COMPLAINTS,
  type SeedComplaint,
} from "@/lib/fixtures";

import type {
  Complaint,
  ComplaintDetail,
  ComplaintFormValues,
  ComplaintListParams,
  ComplaintListResult,
} from "./registry.types";

/**
 * Dummy registry data. **Delete this file when the endpoint lands** — see
 * `registry.api.ts`.
 *
 * ## Projected from the shared seed, not invented here
 *
 * This module used to mint its own `complaint-1`…`complaint-47`. The list
 * looked right and every row was a dead end: clicking one navigated to
 * `/complaints/complaint-3`, which the workspace — reading the shared seed —
 * had never heard of. The registry is the portal's main entry point, so that
 * single mismatch broke the way into almost everything.
 *
 * So the rows come from `@/lib/fixtures` now, like every other module's. The
 * seed carries fifty-eight complaints: sixteen hand-authored ones covering the
 * states that have to render correctly, and forty-two more for depth, so the
 * list has something to page, filter and sort against.
 *
 * The registry row is deliberately thin — identity, status, channel, dates.
 * The narrative and the complainant are not on it, and must not be: a column
 * carrying either would leak a confidential complainant's details into a list
 * that is read across a counter.
 */
function toRow(seed: SeedComplaint): Complaint {
  return {
    id: seed.id,
    publicId: seed.publicId,
    title: seed.title,
    status: seed.status,
    sourceChannel: seed.sourceChannel,
    identityMode: seed.identityMode,
    registeredAtBs: seed.registeredAt?.bs ?? null,
    registeredAtAd: seed.registeredAt?.ad ?? null,
  };
}

/**
 * Newest first, with drafts at the top.
 *
 * A draft has no registration date to sort by — it was never registered — so it
 * cannot take part in the ordering the rest of the list uses. Leading with them
 * is the honest placement: they are the rows most likely to need finishing, and
 * they are the ones whose empty ID and date columns have to render correctly.
 */
const ROWS: Complaint[] = [
  ...SEED_COMPLAINTS.filter((seed) => seed.status === "draft").map(toRow),
  ...SEED_COMPLAINTS.filter((seed) => seed.status !== "draft")
    .slice()
    .sort((a, b) =>
      (b.registeredAt?.ad ?? "").localeCompare(a.registeredAt?.ad ?? ""),
    )
    .map(toRow),
];

/**
 * Mint a public ID the way registration does.
 *
 * The alphabet comes from the seed rather than being redeclared here: it
 * excludes I, L, O and U so a credential read down a phone line cannot come
 * back as 1, 1, 0 or V, and a second copy of that list is a second chance to
 * get it wrong.
 */
function mintPublicId(seed: number): string {
  let suffix = "";
  for (let index = 0; index < 10; index += 1) {
    suffix +=
      PUBLIC_ID_ALPHABET[(seed * 31 + index * 17) % PUBLIC_ID_ALPHABET.length];
  }
  return `GN-2083-${suffix}`;
}

/**
 * Stands in for the endpoint: filters, searches, then pages — in that order,
 * which is the order the server will do it in. Getting the order wrong here
 * would make the total disagree with the rows once the real API lands.
 */
export function listComplaintsFixture(
  params: ComplaintListParams,
): ComplaintListResult {
  const query = params.search.trim().toLowerCase();

  const filtered = ROWS.filter((row) => {
    if (params.status && row.status !== params.status) return false;
    if (params.sourceChannel && row.sourceChannel !== params.sourceChannel) {
      return false;
    }
    if (params.identityMode && row.identityMode !== params.identityMode) {
      return false;
    }
    if (params.registeredAt && row.registeredAtAd !== params.registeredAt) {
      return false;
    }
    // Fiscal year filters on registration, so a draft is never in one.
    if (
      params.fiscalYear &&
      !row.registeredAtBs?.startsWith(params.fiscalYear)
    ) {
      return false;
    }
    // Public ID and title only — never identity, never the description.
    if (
      query &&
      !row.title.toLowerCase().includes(query) &&
      !row.publicId?.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  const start = (params.page - 1) * params.pageSize;
  return {
    rows: filtered.slice(start, start + params.pageSize),
    total: filtered.length,
  };
}

// ── Draft / detail / register ────────────────────────────────────────────────
//
// Held in a module-level map so a draft created on the new page can be read
// back on the edit page within one session. It is not persistence and is not
// pretending to be: a reload starts over, which is the honest behaviour for a
// stub and keeps anyone from building on it.

const CONTENT = new Map<string, ComplaintFormValues>();
let nextId = 1000;

const EMPTY_CONTENT: ComplaintFormValues = {
  title: "",
  description: "",
  staffSummary: "",
  sourceChannel: "phone",
  sourceReference: "",
  verificationNote: "",
  identityMode: "identified",
  complainantName: "",
  complainantPhone: "",
  complainantEmail: "",
  onBehalfOf: "",
};

function findRow(id: string): Complaint | undefined {
  return ROWS.find((row) => row.id === id);
}

function toDetail(row: Complaint): ComplaintDetail {
  const content = CONTENT.get(row.id) ?? {
    ...EMPTY_CONTENT,
    title: row.title,
    sourceChannel: row.sourceChannel,
    identityMode: row.identityMode,
  };
  return { ...row, ...content, isRegistered: row.status !== "draft" };
}

export function getComplaintFixture(id: string): ComplaintDetail {
  const row = findRow(id);
  // A missing complaint is a 404, and the caller renders a not-found state —
  // returning an empty draft instead would silently invent a record.
  if (!row) throw new Error(`Complaint ${id} not found`);
  return toDetail(row);
}

export function createComplaintFixture(
  values: ComplaintFormValues,
): ComplaintDetail {
  nextId += 1;
  const id = `complaint-draft-${nextId}`;
  const row: Complaint = {
    id,
    publicId: null,
    title: values.title,
    status: "draft",
    sourceChannel: values.sourceChannel,
    identityMode: values.identityMode,
    registeredAtBs: null,
    registeredAtAd: null,
  };
  ROWS.unshift(row);
  CONTENT.set(id, values);
  return toDetail(row);
}

export function patchComplaintFixture(
  id: string,
  values: Partial<ComplaintFormValues>,
): ComplaintDetail {
  const row = findRow(id);
  if (!row) throw new Error(`Complaint ${id} not found`);

  const next = { ...(CONTENT.get(id) ?? EMPTY_CONTENT), ...values };
  CONTENT.set(id, next);

  // Content freezes at registration: the endpoint accepts only the staff
  // summary from then on, so the row's own fields stop tracking the form.
  if (row.status === "draft") {
    row.title = next.title;
    row.sourceChannel = next.sourceChannel;
    row.identityMode = next.identityMode;
  }
  return toDetail(row);
}

export function registerComplaintFixture(id: string) {
  const row = findRow(id);
  if (!row) throw new Error(`Complaint ${id} not found`);
  if (row.status !== "draft") {
    // Mirrors COMPLAINTS_COMPLAINT_ALREADY_REGISTERED. The credential went to
    // whoever got here first and cannot be produced again.
    throw new Error("ALREADY_REGISTERED");
  }

  const seed = ROWS.length;
  row.publicId = mintPublicId(seed);
  row.status = "registered";
  row.registeredAtBs = "2083-04-21";
  row.registeredAtAd = "2026-08-05";

  return {
    publicId: row.publicId,
    trackingCredential: [
      credentialGroup(seed, 0),
      credentialGroup(seed, 1),
      credentialGroup(seed, 2),
      credentialGroup(seed, 3),
    ].join("-"),
    registeredAtBs: row.registeredAtBs,
    registeredAtAd: row.registeredAtAd,
    registeredBy: "R. Shrestha",
  };
}

function credentialGroup(seed: number, index: number): string {
  let out = "";
  for (let i = 0; i < 5; i += 1) {
    out +=
      PUBLIC_ID_ALPHABET[
        (seed * 7 + index * 13 + i * 29) % PUBLIC_ID_ALPHABET.length
      ];
  }
  return out;
}
