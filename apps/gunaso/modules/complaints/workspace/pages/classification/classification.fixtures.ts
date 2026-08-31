import {
  findSeedComplaint,
  SEED_ACTOR,
  SEED_CATEGORIES,
  SEED_DISTRICTS,
  SEED_PROVINCES,
  SEED_SERVICE_TYPES,
  SEED_SUBCATEGORIES,
} from "@/lib/fixtures";

import { FIELD_LABELS } from "./classification.constants";
import type {
  ClassificationContent,
  ClassificationField,
  ClassificationFormValues,
  ClassificationRecord,
  ClassificationRevisionEntry,
  VocabularyOption,
} from "./classification.types";

/**
 * Dummy data for the classification tab. Delete this file when
 * `/api/v1/classifications/` is wired — `classification.api.ts` is the only
 * importer.
 *
 * ## The vocabulary
 *
 * `SEED_VocabularyEntry` carries no `status` field — every seed entry stands
 * in for an active one. The `?status=active` query parameter is still
 * modelled on the `.api.ts` functions (and commented there), so the request
 * shape is correct even though this fixture cannot yet demonstrate filtering
 * an inactive entry out.
 *
 * ## Session-only state
 *
 * Assignments and revisions are held in a module-level `Map`, exactly like
 * `registry.fixtures.ts`'s draft `CONTENT` map. This is not persistence and
 * must not be built on — a reload starts over.
 */

function toVocabularyOption(entry: {
  id: string;
  nameEn: string;
  nameNe: string;
  parentId?: string;
}): VocabularyOption {
  return entry;
}

export function listCategoriesFixture(): VocabularyOption[] {
  return SEED_CATEGORIES.map(toVocabularyOption);
}

export function listSubcategoriesFixture(): VocabularyOption[] {
  return SEED_SUBCATEGORIES.map(toVocabularyOption);
}

export function listProvincesFixture(): VocabularyOption[] {
  return SEED_PROVINCES.map(toVocabularyOption);
}

export function listDistrictsFixture(): VocabularyOption[] {
  return SEED_DISTRICTS.map(toVocabularyOption);
}

export function listServiceTypesFixture(): VocabularyOption[] {
  return SEED_SERVICE_TYPES.map(toVocabularyOption);
}

/**
 * The one classification the wireframes walk through, keyed by complaint id.
 * Every other classified complaint in the seed gets a synthesised record
 * from `buildFallbackContent` below rather than a second hand-written one —
 * this is the only row whose exact values a screenshot depends on.
 */
const CMP_001_CONTENT: ClassificationContent = {
  categoryId: "cat-water",
  subcategoryId: "sub-supply",
  provinceId: "prv-3",
  districtId: "dst-ktm",
  municipality: "Kirtipur Municipality",
  ward: "6",
  serviceTypeId: "svc-infra",
  incidentDateBs: "2083-04-10",
  incidentDateAd: "2026-07-25",
  priority: "medium",
  sensitivity: "normal",
  incidentLocation: "Near the community water tank, Ward 6",
};

/**
 * A deterministic, plausible record for a classified complaint the
 * wireframes never detail. Picks vocabulary entries by hashing the complaint
 * id rather than always the first option, so several classified rows do not
 * all read as identical.
 */
function buildFallbackContent(complaintId: string): ClassificationContent {
  let hash = 0;
  for (const char of complaintId) hash = (hash * 31 + char.charCodeAt(0)) % 997;

  const category = SEED_CATEGORIES[hash % SEED_CATEGORIES.length]!;
  const subcategories = SEED_SUBCATEGORIES.filter(
    (entry) => entry.parentId === category.id,
  );
  const subcategory = subcategories[hash % Math.max(subcategories.length, 1)];
  const province = SEED_PROVINCES[hash % SEED_PROVINCES.length]!;
  const districts = SEED_DISTRICTS.filter(
    (entry) => entry.parentId === province.id,
  );
  const district = districts[hash % Math.max(districts.length, 1)];
  const serviceType = SEED_SERVICE_TYPES[hash % SEED_SERVICE_TYPES.length]!;

  return {
    categoryId: category.id,
    subcategoryId: subcategory?.id ?? "",
    provinceId: province.id,
    districtId: district?.id ?? "",
    municipality: "Ward office area",
    ward: String((hash % 12) + 1),
    serviceTypeId: serviceType.id,
    incidentDateBs: "2083-04-05",
    incidentDateAd: "2026-07-20",
    priority: "medium",
    sensitivity: "normal",
    incidentLocation: "",
  };
}

/** Session-only store of assigned/revised records, keyed by complaint id. */
const RECORDS = new Map<string, ClassificationRecord>();

/** Deliberately the same message an id that never existed would produce. */
export class ClassificationNotFoundError extends Error {
  constructor(complaintId: string) {
    super(`No classification for complaint ${complaintId}.`);
    this.name = "ClassificationNotFoundError";
  }
}

/**
 * Reads the classification behind a complaint.
 *
 * A `null` `classificationId` on the seed complaint is not a data gap — it
 * is "unclassified," a real and expected state (see the module doc comment
 * in `classification.tsx`). This throws for exactly that case, mirroring
 * the 404 the real endpoint would return; the tab renders the assign form,
 * not an error, when it catches this.
 */
export function getClassificationFixture(
  complaintId: string,
): ClassificationRecord {
  const cached = RECORDS.get(complaintId);
  if (cached) return cached;

  const seed = findSeedComplaint(complaintId);
  if (!seed || !seed.classificationId) {
    throw new ClassificationNotFoundError(complaintId);
  }

  const content =
    complaintId === "cmp-001"
      ? CMP_001_CONTENT
      : buildFallbackContent(complaintId);

  const record: ClassificationRecord = {
    id: seed.classificationId,
    complaintId,
    ...content,
    lifecycleStatus: "provisional",
    // Empty: the wireframe's "Nothing yet — this is the first assignment."
    // Every classified seed row is presented as freshly assigned, never
    // mid-revision, since the seed carries no revision history of its own.
    revisions: [],
  };
  RECORDS.set(complaintId, record);
  return record;
}

function timestampNow(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${mm}-${dd} ${hh}:${min}`;
}

function labelForValue(field: ClassificationField, value: string): string {
  const lookups: Partial<Record<ClassificationField, VocabularyOption[]>> = {
    categoryId: SEED_CATEGORIES,
    subcategoryId: SEED_SUBCATEGORIES,
    provinceId: SEED_PROVINCES,
    districtId: SEED_DISTRICTS,
    serviceTypeId: SEED_SERVICE_TYPES,
  };
  const entries = lookups[field];
  if (entries) {
    return entries.find((entry) => entry.id === value)?.nameEn ?? value;
  }
  return value || "—";
}

/**
 * Compares stored content against submitted values, field by field, and
 * writes one revision row per field that actually changed.
 *
 * **This is the behaviour the whole tab turns on:** a field re-submitted
 * with the value it already holds produces no row at all. `reason` is
 * attached only to `priority`/`sensitivity` rows — every other field's
 * change needs none (see `classification.types.ts`).
 */
function diffContent(
  previous: ClassificationContent,
  next: ClassificationContent,
  reason: string,
): ClassificationRevisionEntry[] {
  const fields = Object.keys(FIELD_LABELS) as ClassificationField[];
  const timestamp = timestampNow();

  return fields.reduce<ClassificationRevisionEntry[]>((entries, field) => {
    if (previous[field] === next[field]) return entries;

    entries.push({
      id: `rev-${field}-${Date.now()}-${entries.length}`,
      field,
      fromLabel: labelForValue(field, previous[field]),
      toLabel: labelForValue(field, next[field]),
      reason: field === "priority" || field === "sensitivity" ? reason : "",
      actor: SEED_ACTOR.displayName,
      timestamp,
    });
    return entries;
  }, []);
}

/**
 * First assignment. Only reachable when no record exists yet — the caller
 * (`classification.api.ts`) is responsible for calling this rather than
 * `revise` based on that same check, matching the one-way move the UI warns
 * about before calling it.
 */
export function assignClassificationFixture(
  complaintId: string,
  values: ClassificationFormValues,
): ClassificationRecord {
  const seed = findSeedComplaint(complaintId);
  if (!seed) throw new ClassificationNotFoundError(complaintId);

  const record: ClassificationRecord = {
    id: `cls-${complaintId}`,
    complaintId,
    ...values,
    lifecycleStatus: "provisional",
    revisions: [],
  };
  RECORDS.set(complaintId, record);

  // The one-way move: `findSeedComplaint` hands back the live object inside
  // `SEED_COMPLAINTS` (same pattern as `registry.fixtures.ts`'s
  // `registerComplaintFixture`), so mutating it here is what makes
  // `useComplaint`'s next read — after `invalidateKeys` — see the complaint
  // as `under_classification` with a real `classificationId`. There is no
  // symmetric "un-assign" mutation anywhere in this file.
  seed.status = "under_classification";
  seed.classificationId = record.id;

  return record;
}

/**
 * Revises an already-classified record. `reason` is only ever read for the
 * `priority`/`sensitivity` rows `diffContent` produces — an empty string is
 * safe to pass when neither changed.
 *
 * A `finalized` classification moves to `revised` on any accepted change
 * (UC-005); `provisional` and `reviewed` records stay where they are — only
 * a sign-off, once made, is what a later edit visibly disturbs.
 */
export function reviseClassificationFixture(
  complaintId: string,
  values: ClassificationFormValues,
  reason: string,
): ClassificationRecord {
  const existing = getClassificationFixture(complaintId);
  const newRevisions = diffContent(existing, values, reason);

  const record: ClassificationRecord = {
    ...existing,
    ...values,
    lifecycleStatus:
      existing.lifecycleStatus === "finalized"
        ? "revised"
        : existing.lifecycleStatus,
    // Newest first, matching `AppendOnlyTrail`'s convention for field
    // revisions (its own doc comment on "native order").
    revisions: [...newRevisions, ...existing.revisions],
  };
  RECORDS.set(complaintId, record);
  return record;
}

/**
 * Review and finalize move only `lifecycleStatus` — **never** the
 * complaint's own `status`. See `classification.api.ts` for the endpoints
 * these back.
 */
export function reviewClassificationFixture(
  complaintId: string,
): ClassificationRecord {
  const existing = getClassificationFixture(complaintId);
  const record: ClassificationRecord = {
    ...existing,
    lifecycleStatus: "reviewed",
  };
  RECORDS.set(complaintId, record);
  return record;
}

export function finalizeClassificationFixture(
  complaintId: string,
): ClassificationRecord {
  const existing = getClassificationFixture(complaintId);
  const record: ClassificationRecord = {
    ...existing,
    lifecycleStatus: "finalized",
  };
  RECORDS.set(complaintId, record);
  return record;
}
