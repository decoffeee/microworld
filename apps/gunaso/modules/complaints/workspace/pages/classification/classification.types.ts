/**
 * The classification tab's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so
 * these shapes are the frontend's proposal, derived from UC-004 (assign
 * classification) and UC-005 (review/finalize) in
 * `.references/ux-flows/use-cases.md` rather than invented. When the real
 * contract lands, run `/sync-api gunaso classification` and reconcile this
 * file against it — `classification.api.ts` is the only other place that has
 * to move.
 */

/** How urgently the complaint needs attention. */
export type PriorityLevel = "low" | "medium" | "high";

/** How carefully the complaint's content must be handled. */
export type SensitivityLevel = "normal" | "sensitive";

/**
 * Where a classification sits in its own sign-off cycle — separate from the
 * complaint's own status (`ComplaintStatus`). Neither `review` nor
 * `finalize` moves the complaint's status; they only move this value.
 *
 * `revised` is reachable only by editing a `finalized` record — there is no
 * direct `provisional → revised` move.
 */
export type ClassificationLifecycleStatus =
  "provisional" | "reviewed" | "finalized" | "revised";

/** One entry in the curated vocabulary (category, subcategory, service type, province, district). */
export interface VocabularyOption {
  id: string;
  nameEn: string;
  nameNe: string;
  /** Present on subcategory (→ category) and district (→ province). */
  parentId?: string;
}

/**
 * The fields a classification names — and every field this tab writes.
 *
 * **Municipality and ward are free text; category, subcategory, province,
 * district and service type are vocabulary ids.** That asymmetry is real, not
 * an oversight: Nepal's 753 local units are not curated anywhere in this
 * system, so the two fields that would need that list are typed instead of
 * picked. See `.references/ux-flows/wireframes/workspace-classification.html`.
 */
export interface ClassificationContent {
  categoryId: string;
  subcategoryId: string;
  provinceId: string;
  districtId: string;
  /** Free text — see the module doc comment above. */
  municipality: string;
  /** Free text — see the module doc comment above. */
  ward: string;
  serviceTypeId: string;
  /** Bikram Sambat, `YYYY-MM-DD`, as typed by staff — no client-side conversion exists. */
  incidentDateBs: string;
  /** Gregorian, `YYYY-MM-DD`, as typed by staff. */
  incidentDateAd: string;
  /** Changing this on an already-classified record requires a reason. */
  priority: PriorityLevel;
  /** Changing this on an already-classified record requires a reason. */
  sensitivity: SensitivityLevel;
  incidentLocation: string;
}

/** One of `ClassificationContent`'s own keys — what a revision row names. */
export type ClassificationField = keyof ClassificationContent;

/**
 * One row of "what changed and why."
 *
 * Only fields that actually changed ever produce a row — re-submitting a
 * value already stored writes nothing, because the backend compares first
 * (see `classification.fixtures.ts`). `reason` is populated only for
 * `priority`/`sensitivity` rows; every other field changes without one.
 */
export interface ClassificationRevisionEntry {
  id: string;
  field: ClassificationField;
  fromLabel: string;
  toLabel: string;
  /** Empty for every field except `priority` and `sensitivity`. */
  reason: string;
  actor: string;
  /** Already formatted by the API, e.g. `"04-21 11:26"`. */
  timestamp: string;
}

/** One classification, as read. `GET /api/v1/classifications/complaints/{id}/`. */
export interface ClassificationRecord extends ClassificationContent {
  id: string;
  complaintId: string;
  lifecycleStatus: ClassificationLifecycleStatus;
  /** Newest first, matching every other revision trail in this app. */
  revisions: ClassificationRevisionEntry[];
}

/**
 * What the assign/revise form edits.
 *
 * The index signature lives here and **not** on `ClassificationContent` or
 * `ClassificationRecord` — `FormWrapper` constrains its generic to
 * `Record<string, unknown>`, so only the form's value type carries one (see
 * `registry.types.ts`'s `ComplaintFormValues` for the same split, and
 * CLAUDE.md → Anti-Patterns for why the entity types must not).
 */
export interface ClassificationFormValues
  extends ClassificationContent, Record<string, unknown> {}
