import { api } from "@/lib/api";

import type {
  BusinessHour,
  CompanyAdmin,
  MediaPatch,
  ProfilePatch,
} from "./company.types";

/**
 * The API seam for `/company` (`company` 1.4.1).
 *
 * Two endpoints: the profile (`GET` / `PATCH`) and the week (`PUT`). There is
 * no create, no delete and no list — the profile is an enforced singleton — and
 * **there is no hours `GET`**: the week rides on the profile as `hours`.
 */

/** `GET /company/admin/profile/` — the profile, `hours` included. */
export async function getProfile(): Promise<CompanyAdmin> {
  const { data } = await api.get<CompanyAdmin>("/company/admin/profile/");
  return data;
}

/** `PATCH /company/admin/profile/` — text fields only, as JSON. */
export async function updateProfile(
  fields: ProfilePatch,
): Promise<CompanyAdmin> {
  const { data } = await api.patch<CompanyAdmin>(
    "/company/admin/profile/",
    fields,
  );
  return data;
}

/**
 * `PATCH /company/admin/profile/` — **one** image.
 *
 * A file goes as `multipart/form-data` with exactly one part (core refuses two
 * with `BAD_REQUEST`). `null` goes as JSON and clears the slot; the server
 * deletes the file after commit.
 *
 * **Do not set `Content-Type` by hand on the multipart call** — the boundary is
 * generated with the body, and a hand-written header omits it.
 */
export async function patchMedia({
  field,
  file,
}: MediaPatch): Promise<CompanyAdmin> {
  if (file === null) {
    const { data } = await api.patch<CompanyAdmin>("/company/admin/profile/", {
      [field]: null,
    });
    return data;
  }

  const form = new FormData();
  form.append(field, file);
  const { data } = await api.patch<CompanyAdmin>(
    "/company/admin/profile/",
    form,
  );
  return data;
}

/**
 * `PUT /company/admin/hours/` — replace the whole week.
 *
 * **A bare JSON array of exactly seven**, one per `weekday` 0–6. There is no
 * per-day update. `COMPANY_HOURS_INVALID`'s message names the weekday, so it is
 * passed through verbatim (`companyRefusalFor`).
 */
export async function setHours(rows: BusinessHour[]): Promise<BusinessHour[]> {
  const { data } = await api.put<BusinessHour[]>("/company/admin/hours/", rows);
  return data;
}
