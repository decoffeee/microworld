import { api } from "@/lib/api";

import type {
  BusinessHour,
  CompanyAdmin,
  ProfileUpdateInput,
} from "./company.types";

/**
 * The API seam for `/company`.
 *
 * Real signatures over real requests, and the call each one makes named in its
 * own docblock.
 *
 * Three endpoints and one media route (`company` "Endpoints"). There is no
 * create, no delete and no list — the profile is an enforced singleton created
 * server-side on first touch, and the hours are always the whole week.
 */

/**
 * `GET /company/admin/profile/` — the profile, including `pan_number`.
 *
 * Any `is_staff` account may read this, PAN included. The concept's
 * staff-read-only / admin-write split **cannot be expressed** against this
 * contract (open question 3), so there is no second permission to check.
 */
export async function getProfile(): Promise<CompanyAdmin> {
  const { data } = await api.get<CompanyAdmin>("/company/admin/profile/");
  return data;
}

/**
 * `PATCH /company/admin/profile/` — with or without new image bytes.
 *
 * Two shapes on one endpoint, because the contract takes both: fields only
 * goes as plain JSON, and anything carrying files goes as
 * `multipart/form-data`, because JPEG bytes are not JSON.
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
  const files = Object.entries(input.files ?? {}).filter(
    (entry): entry is [string, File] => entry[1] !== undefined,
  );

  if (files.length === 0) {
    const { data } = await api.patch<CompanyAdmin>(
      "/company/admin/profile/",
      input.fields,
    );
    return data;
  }

  const form = new FormData();
  for (const [key, value] of Object.entries(input.fields)) {
    form.append(key, value == null ? "" : String(value));
  }
  for (const [field, file] of files) {
    form.append(field, file);
  }

  // No `Content-Type` here on purpose — see the docblock above.
  const { data } = await api.patch<CompanyAdmin>(
    "/company/admin/profile/",
    form,
  );
  return data;
}

/**
 * `GET /company/admin/hours/` — the week, weekday-ordered.
 *
 * A bare array, not an envelope of one — the same asymmetry the `PUT` has.
 */
export async function listHours(): Promise<BusinessHour[]> {
  const { data } = await api.get<BusinessHour[]>("/company/admin/hours/");
  return data;
}

/**
 * `PUT /company/admin/hours/` — replace the whole week.
 *
 * **`rows` is a bare JSON array of exactly seven, not an object wrapping one** —
 * `company` "Business hours" is explicit, and an object body is refused, so the
 * array is passed straight through as the request body. One row per `weekday`
 * 0–6, each exactly once, and there is no per-day update: this replaces
 * wholesale, and re-submitting the same week is fully supported.
 *
 * `COMPANY_HOURS_INVALID` comes back when the weekdays are not exactly 0–6 once
 * each, an open row is missing a time, or close is not after open — and its
 * message **names the weekday**, so it is passed through verbatim rather than
 * reworded (`companyRefusalFor`).
 */
export async function setHours(rows: BusinessHour[]): Promise<BusinessHour[]> {
  const { data } = await api.put<BusinessHour[]>("/company/admin/hours/", rows);
  return data;
}
