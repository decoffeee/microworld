/**
 * Profiles write commands — one typed function per mutating endpoint, with its
 * payload type exported alongside. Hooks live in `./mutations`; this file is
 * transport only.
 *
 * Writes split the same way reads do: `updateMyBiography` is authorized by
 * ownership and works with no provisioning, while every name, photo and
 * section write goes through the permission engine with an admin key. Expect
 * `403 PROFILES_PROFILE_PERMISSION_DENIED` on the latter for an ordinary
 * employee and render it as an explanation, not a failure.
 *
 * Two backend behaviours worth designing around rather than discovering:
 *
 * - **Editing a verified record silently reverts it to `unverified`** unless
 *   the actor holds verify authority. Warn before saving.
 * - **There is no DELETE on any section resource.** The only exits are
 *   `is_active: false` where the model supports it, or archiving the whole
 *   profile. Do not render a delete control.
 */

import api from "@/lib/api";
import type {
  EmployeeProfileAdmin,
  EmployeeProfileSelf,
  EmployeeProfileWrite,
  ProfileBiographyWrite,
  ProfileName,
  ProfileNameUpdate,
  ProfileNameWrite,
  ProfilePhoto,
  ProfilePhotoUpload,
  SectionReadMap,
  SectionSegment,
  SectionWriteMap,
  VerifyProfilePayload,
} from "./types";

const BASE = "/api/v1/profiles";

export interface ReasonPayload {
  reason?: string;
}

/* ------------------------------------------------------------------------ */
/* Self-service                                                              */
/* ------------------------------------------------------------------------ */

/**
 * The only biography write path in the module. Authorized by ownership.
 * Editing a verified biography reverts it to `unverified`.
 */
export async function updateMyBiography(
  payload: ProfileBiographyWrite,
  organization?: string,
): Promise<EmployeeProfileSelf> {
  const { data } = await api.patch<EmployeeProfileSelf>(
    `${BASE}/me/biography/`,
    payload,
    { params: organization ? { organization } : undefined },
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Administrative root profile                                               */
/* ------------------------------------------------------------------------ */

export interface CreateProfilePayload extends EmployeeProfileWrite {
  membership_id: string;
}

export async function createProfile(
  payload: CreateProfilePayload,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.post<EmployeeProfileAdmin>(`${BASE}/`, payload);
  return data;
}

/**
 * Root descriptive fields only — no biography fields exist on this serializer.
 * **The first update moves a `draft` profile to `active`, and that is not
 * reversible except by archiving**, so do not present the first save as a
 * draft-preserving action.
 */
export async function updateProfile(
  profileId: string,
  payload: EmployeeProfileWrite & ReasonPayload,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.patch<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/`,
    payload,
  );
  return data;
}

/**
 * Verification. Only `employee_profile`, `name` and `biography` are accepted —
 * the serializer rejects every section value with a 400 even though the
 * service layer supports eleven more. A generic per-section verify UI cannot
 * be built against this endpoint.
 */
export async function verifyProfile(
  profileId: string,
  payload: VerifyProfilePayload,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.post<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/verify/`,
    payload,
  );
  return data;
}

/** Blocks every subsequent write to the profile and all its section records. */
export async function archiveProfile(
  profileId: string,
  payload: { reason: string },
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.post<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/archive/`,
    payload,
  );
  return data;
}

export async function restoreProfile(
  profileId: string,
  payload?: ReasonPayload,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.post<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/restore/`,
    payload ?? {},
  );
  return data;
}

export interface ReviewProfilePayload {
  /**
   * Omitting this leaves the profile with NO scheduled next review rather than
   * a default one, so it never appears in an expiry report again.
   */
  next_review_due_at?: string | null;
  note?: string;
}

/** Satisfies the `review_status` completion group, which only HR can. */
export async function reviewProfile(
  profileId: string,
  payload: ReviewProfilePayload,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.post<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/review/`,
    payload,
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Names                                                                     */
/* ------------------------------------------------------------------------ */

/** Creating a primary name demotes the prior primary of the same type. */
export async function addProfileName(
  profileId: string,
  payload: ProfileNameWrite,
): Promise<ProfileName> {
  const { data } = await api.post<ProfileName>(
    `${BASE}/${profileId}/names/`,
    payload,
  );
  return data;
}

/** A verified legal name refuses this with `_VERIFIED_FIELD_LOCKED` (409). */
export async function updateProfileName(
  profileId: string,
  nameId: string,
  payload: ProfileNameUpdate,
): Promise<ProfileName> {
  const { data } = await api.patch<ProfileName>(
    `${BASE}/${profileId}/names/${nameId}/`,
    payload,
  );
  return data;
}

/**
 * The only correct way to change primacy — setting `is_primary` on an update
 * is `PROFILES_PROFILE_NAME_PRIMARY_CONFLICT`. Demotes the prior primary of
 * that type in the same call.
 */
export async function setPrimaryName(
  profileId: string,
  nameId: string,
): Promise<ProfileName> {
  const { data } = await api.post<ProfileName>(
    `${BASE}/${profileId}/names/${nameId}/set-primary/`,
    {},
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Photos                                                                    */
/* ------------------------------------------------------------------------ */

/**
 * Upload a photo. EXIF is stripped and the bytes are re-encoded into the
 * `documents` file lake, so the returned `sha256_checksum` describes the
 * stored image rather than the file that was sent.
 *
 * Because images take the sanitized release path, a profile photo is
 * retrievable immediately — unlike a document upload, there is no scan wait.
 */
export async function uploadProfilePhoto(
  profileId: string,
  payload: ProfilePhotoUpload,
): Promise<ProfilePhoto> {
  const form = new FormData();
  form.append("image", payload.image);
  if (payload.photo_type) form.append("photo_type", payload.photo_type);
  if (payload.visibility_classification) {
    form.append("visibility_classification", payload.visibility_classification);
  }
  if (payload.make_current !== undefined) {
    form.append("make_current", String(payload.make_current));
  }
  const { data } = await api.post<ProfilePhoto>(
    `${BASE}/${profileId}/photos/`,
    form,
  );
  return data;
}

/** Supersedes the previous current photo everywhere it appears. */
export async function setCurrentPhoto(
  profileId: string,
  photoId: string,
): Promise<ProfilePhoto> {
  const { data } = await api.post<ProfilePhoto>(
    `${BASE}/${profileId}/photos/${photoId}/set-current/`,
    {},
  );
  return data;
}

/**
 * **Retires a photo — it does not delete it.** The row and the stored file are
 * both kept; only the current flag is cleared. The response carries no `data`,
 * just a message, so there is nothing to return. Do not label the control
 * "Delete".
 */
export async function retireProfilePhoto(
  profileId: string,
  photoId: string,
): Promise<void> {
  await api.delete(`${BASE}/${profileId}/photos/${photoId}/`);
}

/* ------------------------------------------------------------------------ */
/* Sections                                                                  */
/* ------------------------------------------------------------------------ */

/**
 * Correlated `(segment, payload)` argument pair.
 *
 * A plain `(segment: S, payload: SectionWriteMap[S])` looks equivalent but is
 * unsound the moment the segment is dynamic — which is exactly how the section
 * editor uses it. With `S` instantiated as the whole `SectionSegment` union,
 * `SectionWriteMap[S]` widens to a union of all thirteen write shapes, so
 * passing a citizenship payload for `"skills"` type-checks cleanly and fails
 * only at the backend.
 *
 * Distributing over the union first makes the pair a union of matched tuples,
 * so a mismatched combination has no member to satisfy.
 */
export type SectionCreateArgs<S extends SectionSegment> = {
  [K in SectionSegment]: [segment: K, payload: SectionWriteMap[K]];
}[S];

export type SectionUpdateArgs<S extends SectionSegment> = {
  [K in SectionSegment]: [
    segment: K,
    itemId: string,
    payload: Partial<SectionWriteMap[K]>,
  ];
}[S];

/**
 * Create a section record. Typed by segment, so
 * `createSectionItem(id, "skills", { skill_name: "…" })` checks its payload
 * against `ProfileSkillWrite` — and rejects one belonging to another section.
 */
export async function createSectionItem<S extends SectionSegment>(
  profileId: string,
  ...[segment, payload]: SectionCreateArgs<S>
): Promise<SectionReadMap[S]> {
  const { data } = await api.post<SectionReadMap[S]>(
    `${BASE}/${profileId}/${segment}/`,
    payload,
  );
  return data;
}

/**
 * Update a section record. **Editing a verified record reverts it to
 * `unverified`** unless the actor can verify — warn before saving, because
 * anything gating on verification will start failing.
 */
export async function updateSectionItem<S extends SectionSegment>(
  profileId: string,
  ...[segment, itemId, payload]: SectionUpdateArgs<S>
): Promise<SectionReadMap[S]> {
  const { data } = await api.patch<SectionReadMap[S]>(
    `${BASE}/${profileId}/${segment}/${itemId}/`,
    payload,
  );
  return data;
}
