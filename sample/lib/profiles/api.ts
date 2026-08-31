/**
 * Profiles read fetchers. Endpoints → typed calls, nothing else.
 *
 * Two rules hold across this whole file:
 *
 * 1. **Always send `?organization`.** It is hard-required on the directory
 *    (400 without it) and, on admin and section reads, silently optional but
 *    effectively required — the view forwards it straight into the permission
 *    check, so omitting it evaluates at `organization_id=null`, which only a
 *    global-scoped grant satisfies. The signatures below make it mandatory
 *    wherever the backend reads it.
 * 2. **`/me/*` is ownership-authorized; everything else is not.** The five
 *    `/me/` endpoints never call the permission engine, so they work with no
 *    `profiles.*` provisioning at all. Every other read here can return
 *    `403 PROFILES_PROFILE_PERMISSION_DENIED` for an ordinary employee.
 */

import api from "@/lib/api";
// Leaf import, not the barrel: `@/lib/work` re-exports `directory.ts`, which
// pulls @peppermint/ui — and with it the whole icon set — into every consumer of
// this data layer.
import { toPage } from "@/lib/work/mappers";
import type {
  Completion,
  DirectoryParams,
  EmployeeProfileAdmin,
  EmployeeProfileDirectory,
  EmployeeProfileSelf,
  EmployeeProfileSummary,
  Page,
  Paginated,
  ProfileAccessEvent,
  ProfileChangeEvent,
  ProfileListParams,
  ProfileName,
  ProfilePhoto,
  SectionReadMap,
  SectionSegment,
} from "./types";

const BASE = "/api/v1/profiles";

/**
 * Permission-key base per section segment — the authoritative table.
 *
 * NEVER derive a key from the URL segment: `emergency-contacts` maps to
 * `profiles.emergency_contact` and `professional-memberships` to
 * `profiles.professional_membership`, both breaking the `profile_` prefix the
 * other eleven follow. Used for explaining a denial, not for enforcing it.
 */
export const SECTION_PERMISSION_BASE: Record<SectionSegment, string> = {
  contacts: "profiles.profile_contact",
  addresses: "profiles.profile_address",
  "emergency-contacts": "profiles.emergency_contact",
  education: "profiles.profile_education",
  certifications: "profiles.profile_certification",
  skills: "profiles.profile_skill",
  languages: "profiles.profile_language",
  citizenships: "profiles.profile_citizenship",
  training: "profiles.profile_training",
  "career-history": "profiles.profile_career_history",
  awards: "profiles.profile_award",
  "professional-memberships": "profiles.professional_membership",
  publications: "profiles.profile_publication",
};

/**
 * Sections whose list read writes a `restricted_view` access event against the
 * viewer. Fetch these on explicit disclosure only — never prefetch, never poll.
 */
export const AUDITED_SECTION_SEGMENTS: readonly SectionSegment[] = [
  "emergency-contacts",
];

/**
 * The backend parses booleans inconsistently across this module (admin list
 * accepts `"true"|"1"`, the directory accepts `"true"|"1"|"yes"`). Lowercase
 * `"true"` satisfies every one of them, so every boolean goes out through here.
 */
function boolParam(value: boolean | undefined): "true" | "false" | undefined {
  if (value === undefined) return undefined;
  return value ? "true" : "false";
}

/* ------------------------------------------------------------------------ */
/* Self-service                                                              */
/* ------------------------------------------------------------------------ */

/**
 * The subject's own profile, including their full confidential biography.
 * `404` means no profile exists in this context — the subject cannot create
 * one, so route them to an administrator. `400 CONTEXT_REQUIRED` means they
 * hold several memberships and must pick one.
 */
export async function getMyProfile(
  organization?: string,
): Promise<EmployeeProfileSelf> {
  const { data } = await api.get<EmployeeProfileSelf>(`${BASE}/me/`, {
    params: organization ? { organization } : undefined,
  });
  return data;
}

/**
 * Which organizations the subject has a profile in. **Unpaginated** — `data`
 * is a plain array, not the `{ data, meta }` envelope. An empty array means no
 * profile exists anywhere yet.
 */
export async function getMyProfileContexts(): Promise<
  EmployeeProfileSummary[]
> {
  const { data } = await api.get<EmployeeProfileSummary[]>(
    `${BASE}/me/contexts/`,
  );
  return data;
}

/** Completion signals for the subject's own profile. Not paginated. */
export async function getMyCompletion(
  organization?: string,
): Promise<Completion> {
  const { data } = await api.get<Completion>(`${BASE}/me/completion/`, {
    params: organization ? { organization } : undefined,
  });
  return data;
}

/**
 * The subject's own change history.
 *
 * Does NOT write an access event — `SelfHistoryView` records nothing, unlike
 * the administrative `/{id}/history/`. Free to refetch.
 */
export async function listMyHistory(
  organization?: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<ProfileChangeEvent>> {
  const { data } = await api.get<Paginated<ProfileChangeEvent>>(
    `${BASE}/me/history/`,
    { params: { ...params, ...(organization ? { organization } : {}) } },
  );
  return toPage(data);
}

/* ------------------------------------------------------------------------ */
/* Administrative                                                            */
/* ------------------------------------------------------------------------ */

export async function listProfiles(
  params: ProfileListParams,
): Promise<Page<EmployeeProfileSummary>> {
  const { data } = await api.get<Paginated<EmployeeProfileSummary>>(
    `${BASE}/`,
    {
      params: {
        ...params,
        directory_visible: boolParam(params.directory_visible),
      },
    },
  );
  return toPage(data);
}

/**
 * Admin detail.
 *
 * Does NOT write an access event, despite what `profiles_flows.md` step 8 says:
 * `ProfileDetailView.get` never calls `record_profile_access`
 * (`profiles/views.py:263-278`). Only `/{id}/history/`, `/{id}/access-events/`
 * and the emergency-contacts list do. Free to refetch.
 */
export async function getProfile(
  profileId: string,
  organization: string,
): Promise<EmployeeProfileAdmin> {
  const { data } = await api.get<EmployeeProfileAdmin>(
    `${BASE}/${profileId}/`,
    { params: { organization } },
  );
  return data;
}

export async function getProfileCompletion(
  profileId: string,
  organization: string,
): Promise<Completion> {
  const { data } = await api.get<Completion>(
    `${BASE}/${profileId}/completion/`,
    { params: { organization } },
  );
  return data;
}

/** **Writes a `history_view` access event.** Never poll or auto-refresh. */
export async function listProfileHistory(
  profileId: string,
  organization: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<ProfileChangeEvent>> {
  const { data } = await api.get<Paginated<ProfileChangeEvent>>(
    `${BASE}/${profileId}/history/`,
    { params: { ...params, organization } },
  );
  return toPage(data);
}

/** Reading the access log appends to it. Never poll or auto-refresh. */
export async function listProfileAccessEvents(
  profileId: string,
  organization: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<ProfileAccessEvent>> {
  const { data } = await api.get<Paginated<ProfileAccessEvent>>(
    `${BASE}/${profileId}/access-events/`,
    { params: { ...params, organization } },
  );
  return toPage(data);
}

/* ------------------------------------------------------------------------ */
/* Names                                                                     */
/* ------------------------------------------------------------------------ */

/** Checks `profiles.employee_profile.read`, not `profiles.profile_name.list`. */
export async function listProfileNames(
  profileId: string,
  organization: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<ProfileName>> {
  const { data } = await api.get<Paginated<ProfileName>>(
    `${BASE}/${profileId}/names/`,
    { params: { ...params, organization } },
  );
  return toPage(data);
}

export async function getProfileName(
  profileId: string,
  nameId: string,
  organization: string,
): Promise<ProfileName> {
  const { data } = await api.get<ProfileName>(
    `${BASE}/${profileId}/names/${nameId}/`,
    { params: { organization } },
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Photos                                                                    */
/* ------------------------------------------------------------------------ */

/**
 * The current photo's metadata. `404` when there is none — a normal state, not
 * an error. Checks `profiles.employee_profile.read` (not a photo key), so it
 * succeeds wherever the profile itself is readable.
 *
 * The bytes are a separate, authenticated fetch — see `./photos`.
 */
export async function getCurrentPhoto(
  profileId: string,
  organization: string,
): Promise<ProfilePhoto> {
  const { data } = await api.get<ProfilePhoto>(
    `${BASE}/${profileId}/photos/current/`,
    { params: { organization } },
  );
  return data;
}

/** Absolute path of a photo's byte stream. Requires the bearer token. */
export function photoDownloadPath(profileId: string, photoId: string): string {
  return `${BASE}/${profileId}/photos/${photoId}/download/`;
}

/* ------------------------------------------------------------------------ */
/* Directory                                                                 */
/* ------------------------------------------------------------------------ */

export async function searchDirectory(
  params: DirectoryParams,
): Promise<Page<EmployeeProfileDirectory>> {
  const { data } = await api.get<Paginated<EmployeeProfileDirectory>>(
    `${BASE}/directory/`,
    {
      params: {
        ...params,
        directory_visible: boolParam(params.directory_visible),
        has_photo: boolParam(params.has_photo),
        include_descendant_units: boolParam(params.include_descendant_units),
      },
    },
  );
  return toPage(data);
}

/**
 * One directory card.
 *
 * Does NOT write an access event. `profiles_flows.md` says browsing is recorded
 * and readable by the subject's administrator, but `DirectoryDetailView.get`
 * (`profiles/views.py:699-721`) records nothing — so **the UI must not tell
 * users their browsing is logged**, which would be a false claim about their
 * privacy in either direction.
 *
 * A hidden or out-of-scope profile is a `404`, which should read as "not in the
 * directory" rather than an error worth retrying.
 */
export async function getDirectoryProfile(
  profileId: string,
  organization: string,
): Promise<EmployeeProfileDirectory> {
  const { data } = await api.get<EmployeeProfileDirectory>(
    `${BASE}/directory/${profileId}/`,
    { params: { organization } },
  );
  return data;
}

/* ------------------------------------------------------------------------ */
/* Sections                                                                  */
/* ------------------------------------------------------------------------ */

/**
 * List one section's records. Typed by segment, so `listSection(id, "skills")`
 * resolves to `Page<ProfileSkill>` without a cast.
 *
 * `emergency-contacts` writes a `restricted_view` access event on every call
 * (`AUDITED_SECTION_SEGMENTS`) — fetch on explicit disclosure only.
 */
export async function listSection<S extends SectionSegment>(
  profileId: string,
  segment: S,
  organization: string,
  params?: { page?: number; page_size?: number },
): Promise<Page<SectionReadMap[S]>> {
  const { data } = await api.get<Paginated<SectionReadMap[S]>>(
    `${BASE}/${profileId}/${segment}/`,
    { params: { ...params, organization } },
  );
  return toPage(data);
}

export async function getSectionItem<S extends SectionSegment>(
  profileId: string,
  segment: S,
  itemId: string,
  organization: string,
): Promise<SectionReadMap[S]> {
  const { data } = await api.get<SectionReadMap[S]>(
    `${BASE}/${profileId}/${segment}/${itemId}/`,
    { params: { organization } },
  );
  return data;
}
