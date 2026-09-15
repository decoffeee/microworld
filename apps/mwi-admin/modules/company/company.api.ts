import type {
  BusinessHour,
  CompanyAdmin,
  ProfileUpdateInput,
} from "./company.types";
import {
  getProfileFixture,
  listHoursFixture,
  setHoursFixture,
  updateProfileFixture,
} from "./company.fixtures";

/**
 * The API seam for `/company`.
 *
 * Real signatures, stubbed bodies, and the call each one becomes written into
 * its own docblock. Phase 10 replaces the bodies and deletes
 * `company.fixtures.ts`; nothing above this file changes.
 *
 * Three endpoints and one media route (`company` "Endpoints"). There is no
 * create, no delete and no list — the profile is an enforced singleton created
 * server-side on first touch, and the hours are always the whole week.
 */

/**
 * The profile, including `pan_number`.
 *
 * ```ts
 * const { data } = await api.get<CompanyAdmin>("/company/admin/profile/");
 * return data;
 * ```
 *
 * Any `is_staff` account may read this, PAN included. The concept's
 * staff-read-only / admin-write split **cannot be expressed** against this
 * contract (open question 3), so there is no second permission to check.
 */
export async function getProfile(): Promise<CompanyAdmin> {
  return getProfileFixture();
}

/**
 * Patch the profile, with or without new image bytes.
 *
 * Two shapes on one endpoint, because the contract takes both:
 *
 * ```ts
 * // Fields only — plain JSON.
 * const { data } = await api.patch<CompanyAdmin>(
 *   "/company/admin/profile/",
 *   input.fields,
 * );
 *
 * // With files — multipart, because JPEG bytes are not JSON.
 * const form = new FormData();
 * for (const [key, value] of Object.entries(input.fields)) {
 *   form.append(key, value == null ? "" : String(value));
 * }
 * for (const [field, file] of Object.entries(input.files ?? {})) {
 *   form.append(field, file);
 * }
 * const { data } = await api.patch<CompanyAdmin>(
 *   "/company/admin/profile/",
 *   form,
 * );
 * ```
 *
 * **Do not set `Content-Type` by hand on the multipart call.** The boundary is
 * generated with the body, and a hand-written header omits it — the request
 * then arrives as an unparseable blob and the server rejects every field at
 * once, which reads like a validation storm rather than one mistake.
 *
 * The response carries refreshed `media` paths for anything uploaded, but
 * **the path does not change when the bytes do** — `updated_at` is the only
 * thing that moves, which is why it is the cache-buster.
 */
export async function updateProfile(
  input: ProfileUpdateInput,
): Promise<CompanyAdmin> {
  return updateProfileFixture(input);
}

/**
 * The week, weekday-ordered.
 *
 * ```ts
 * const { data } = await api.get<BusinessHour[]>("/company/admin/hours/");
 * return data;
 * ```
 *
 * A bare array, not an envelope of one — the same asymmetry the `PUT` has.
 */
export async function listHours(): Promise<BusinessHour[]> {
  return listHoursFixture();
}

/**
 * Replace the whole week.
 *
 * ```ts
 * const { data } = await api.put<BusinessHour[]>(
 *   "/company/admin/hours/",
 *   rows,
 * );
 * ```
 *
 * **`rows` is a bare JSON array of exactly seven, not an object wrapping one** —
 * `company` "Business hours" is explicit, and an object body is refused. One row
 * per `weekday` 0–6, each exactly once, and there is no per-day update: this
 * replaces wholesale, and re-submitting the same week is fully supported.
 *
 * `COMPANY_HOURS_INVALID` comes back when the weekdays are not exactly 0–6 once
 * each, an open row is missing a time, or close is not after open — and its
 * message **names the weekday**, so it is passed through verbatim rather than
 * reworded (`companyRefusalFor`).
 */
export async function setHours(rows: BusinessHour[]): Promise<BusinessHour[]> {
  return setHoursFixture(rows);
}
