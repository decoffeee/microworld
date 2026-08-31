import {
  assignClassificationFixture,
  finalizeClassificationFixture,
  getClassificationFixture,
  listCategoriesFixture,
  listDistrictsFixture,
  listProvincesFixture,
  listServiceTypesFixture,
  listSubcategoriesFixture,
  reviewClassificationFixture,
  reviseClassificationFixture,
} from "./classification.fixtures";
import type {
  ClassificationFormValues,
  ClassificationRecord,
  VocabularyOption,
} from "./classification.types";

/**
 * The classification tab's API layer — and the integration seam.
 *
 * No mock server and no artificial latency — the same choice every other
 * `.api.ts` in this app makes (see `registry.api.ts`).
 *
 * ## Two things the swap to a live endpoint must preserve
 *
 * **A 404 on the record GET means "unclassified," not "broken."** A
 * complaint that has never been assigned a classification returns 404, and
 * the tab renders the assign form for that response, not an error state —
 * see `classification.tsx`'s module doc comment. Do not add retry logic
 * around this call; retrying a 404 only delays the correct render.
 *
 * **Assigning is one-way.** `POST .../` only ever fires when no record
 * exists yet, and there is no endpoint that undoes it. `PATCH .../` is the
 * only path once a record exists. This file's two functions
 * (`assignClassification` / `reviseClassification`) intentionally do not
 * share a body, so a future edit cannot quietly let one call the other's
 * endpoint.
 */

export const CLASSIFICATIONS_ENDPOINT = "/api/v1/classifications/complaints";

/** `GET /api/v1/classifications/complaints/{complaintId}/` */
export async function fetchClassification(
  complaintId: string,
): Promise<ClassificationRecord> {
  return getClassificationFixture(complaintId);
}

/**
 * `POST /api/v1/classifications/complaints/{complaintId}/`
 *
 * First assignment only. Moves the complaint from `registered` to
 * `under_classification` server-side — this call carries no `reason`,
 * because nothing is being changed yet, only set for the first time.
 */
export async function assignClassification(
  complaintId: string,
  values: ClassificationFormValues,
): Promise<ClassificationRecord> {
  return assignClassificationFixture(complaintId, values);
}

/**
 * `PATCH /api/v1/classifications/complaints/{complaintId}/`
 *
 * Every field that actually changes writes one revision row; a field
 * resubmitted with the value already stored writes nothing — the server
 * compares first (modelled in `classification.fixtures.ts`'s `diffContent`,
 * which this call's real body would not need — the comparison is the
 * server's, not this file's).
 *
 * `reason` is required by the server only when `priority` or `sensitivity`
 * differs from the stored value; the caller (`classification.tsx`) is
 * responsible for gathering it before this fires — see
 * `openReasonConfirmModal` there. Pass `""` when neither changed.
 */
export async function reviseClassification(
  complaintId: string,
  values: ClassificationFormValues,
  reason: string,
): Promise<ClassificationRecord> {
  return reviseClassificationFixture(complaintId, values, reason);
}

/**
 * `POST /api/v1/classifications/complaints/{complaintId}/review/`
 *
 * Moves `lifecycleStatus` to `reviewed`. **Never moves the complaint's own
 * `status`** — the two lifecycles are independent (UC-005).
 */
export async function reviewClassification(
  complaintId: string,
): Promise<ClassificationRecord> {
  return reviewClassificationFixture(complaintId);
}

/**
 * `POST /api/v1/classifications/complaints/{complaintId}/finalize/`
 *
 * Moves `lifecycleStatus` to `finalized`. Also never touches the complaint's
 * own `status`. A later edit to a `finalized` record moves it to `revised`,
 * not back to `provisional` — see `reviseClassificationFixture`.
 */
export async function finalizeClassification(
  complaintId: string,
): Promise<ClassificationRecord> {
  return finalizeClassificationFixture(complaintId);
}

/**
 * The four vocabulary lists. Every call models `?status=active` — a
 * vocabulary picker must never offer a retired entry — even though the
 * shared seed (`SEED_VocabularyEntry`) carries no `status` field to filter
 * on yet (see `classification.fixtures.ts`'s module doc comment).
 */

/** `GET /api/v1/classifications/vocabulary/categories/?status=active` */
export async function fetchCategories(): Promise<VocabularyOption[]> {
  return listCategoriesFixture();
}

/** `GET /api/v1/classifications/vocabulary/subcategories/?status=active` */
export async function fetchSubcategories(): Promise<VocabularyOption[]> {
  return listSubcategoriesFixture();
}

/** `GET /api/v1/classifications/vocabulary/provinces/?status=active` */
export async function fetchProvinces(): Promise<VocabularyOption[]> {
  return listProvincesFixture();
}

/** `GET /api/v1/classifications/vocabulary/districts/?status=active` */
export async function fetchDistricts(): Promise<VocabularyOption[]> {
  return listDistrictsFixture();
}

/** `GET /api/v1/classifications/vocabulary/service-types/?status=active` */
export async function fetchServiceTypes(): Promise<VocabularyOption[]> {
  return listServiceTypesFixture();
}
