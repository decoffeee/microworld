/**
 * Profiles-domain error handling — the frozen error-code → user-message +
 * UI-state map, following `lib/work/errors.ts`. Every code traces to
 * docs/api-contracts/profiles.md "Error codes".
 *
 * Two profiles-specific rules the copy encodes:
 *
 * - A `404` covers "doesn't exist" AND "outside your scope", deliberately, so
 *   the two are indistinguishable. Never render a denied state for one.
 * - A `403` is routine here rather than exceptional: this module enforces its
 *   permission keys on every action including reads, so an ordinary employee
 *   with no `profiles.*` role binding gets one from every endpoint except
 *   `/me/*`. The copy has to explain rather than alarm.
 */

import type { AxiosError } from "axios";

export interface ProfilesApiErrorShape {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type ProfilesErrorUiState =
  | "auth" // 401 — session expired
  | "permission" // 403 — no role binding carries this key
  | "context_required" // 400 — organization not specified; show the picker
  | "not_found" // 404 — unknown OR out of scope; never "denied"
  | "conflict" // 409 — already exists / locked / wrong state
  | "validation" // 400/422 — inline field error
  | "unknown";

interface ProfilesErrorMeta {
  message: string;
  ui: ProfilesErrorUiState;
}

export const PROFILES_ERROR_MESSAGES: Record<string, ProfilesErrorMeta> = {
  PROFILES_PROFILE_PERMISSION_DENIED: {
    message:
      "Your account isn't authorised for this yet. An administrator needs to grant it.",
    ui: "permission",
  },
  PROFILES_PROFILE_ORGANIZATION_SCOPE_DENIED: {
    message: "Your access doesn't cover this organization.",
    ui: "permission",
  },
  PROFILES_PROFILE_FIELD_ACCESS_DENIED: {
    message: "You don't have access to these fields.",
    ui: "permission",
  },
  PROFILES_PROFILE_CONTEXT_REQUIRED: {
    message: "Choose which organization this applies to.",
    ui: "context_required",
  },
  PROFILES_PROFILE_NOT_FOUND: {
    message: "That profile couldn't be found.",
    ui: "not_found",
  },
  PROFILES_PROFILE_NAME_NOT_FOUND: {
    message: "That name record couldn't be found.",
    ui: "not_found",
  },
  PROFILES_PROFILE_SECTION_NOT_FOUND: {
    message: "That record couldn't be found.",
    ui: "not_found",
  },
  PROFILES_PROFILE_PHOTO_NOT_FOUND: {
    message: "That photo isn't available.",
    ui: "not_found",
  },
  PROFILES_PROFILE_ALREADY_EXISTS: {
    message: "This person already has a profile.",
    ui: "conflict",
  },
  PROFILES_PROFILE_INVALID_STATE: {
    message: "That isn't possible in the profile's current state.",
    ui: "conflict",
  },
  PROFILES_PROFILE_VERIFIED_FIELD_LOCKED: {
    message:
      "This record is verified and can't be edited. It has to be re-verified instead.",
    ui: "conflict",
  },
  PROFILES_PROFILE_NAME_PRIMARY_CONFLICT: {
    message: "Use “Set as primary” to change which name is primary.",
    ui: "conflict",
  },
  PROFILES_PROFILE_CONTACT_DUPLICATE: {
    message: "That contact is already on this profile.",
    ui: "conflict",
  },
  PROFILES_PROFILE_DATA_CONFLICT: {
    message: "This was changed elsewhere. Refresh and try again.",
    ui: "conflict",
  },
  PROFILES_PROFILE_ACTOR_NOT_HUMAN: {
    message: "Profiles only apply to people, not system accounts.",
    ui: "validation",
  },
  PROFILES_PROFILE_MEMBERSHIP_NOT_ELIGIBLE: {
    message:
      "This membership isn't eligible for a profile yet — it needs to be accepted first.",
    ui: "validation",
  },
  PROFILES_PROFILE_MEMBERSHIP_INVALID: {
    message: "That membership isn't valid for a profile.",
    ui: "validation",
  },
  PROFILES_PROFILE_ARCHIVE_REASON_REQUIRED: {
    message: "A reason is required to archive a profile.",
    ui: "validation",
  },
  PROFILES_PROFILE_DATE_RANGE_INVALID: {
    message: "The end date can't be before the start date.",
    ui: "validation",
  },
  PROFILES_PROFILE_CERTIFICATION_DATE_INVALID: {
    message: "The expiry date can't be before the issue date.",
    ui: "validation",
  },
  PROFILES_PROFILE_URL_INVALID: {
    message: "Enter a full web address starting with http:// or https://.",
    ui: "validation",
  },
  PROFILES_PROFILE_RESTRICTED_REASON_REQUIRED: {
    message: "A reason is required to view this.",
    ui: "validation",
  },
  PROFILES_PROFILE_VERIFICATION_REQUIRED: {
    message: "This record has to be verified first.",
    ui: "validation",
  },
  PROFILES_PROFILE_PHOTO_INVALID_TYPE: {
    message: "That file isn't a JPEG, PNG or WebP image.",
    ui: "validation",
  },
  PROFILES_PROFILE_PHOTO_TOO_LARGE: {
    message: "That image is too large.",
    ui: "validation",
  },
  PROFILES_PROFILE_PHOTO_DIMENSIONS_INVALID: {
    message: "That image's dimensions are outside the allowed range.",
    ui: "validation",
  },
};

const UNKNOWN: ProfilesErrorMeta = {
  message: "Something went wrong. Please try again.",
  ui: "unknown",
};

/** Pull the structured error envelope off a rejected api call. */
export function getProfilesApiError(error: unknown): ProfilesApiErrorShape {
  const axiosError = error as AxiosError<{ error?: ProfilesApiErrorShape }>;
  const apiError = axiosError?.response?.data?.error;
  if (apiError?.code) return apiError;
  return { code: "UNKNOWN_ERROR", message: UNKNOWN.message };
}

/** HTTP status of a rejected api call, if any. */
export function getProfilesErrorStatus(error: unknown): number | undefined {
  return (error as AxiosError | undefined)?.response?.status;
}

/** User-facing copy (code map first, then server message, then fallback). */
export function getProfilesErrorMessage(error: unknown): string {
  const { code, message } = getProfilesApiError(error);
  return PROFILES_ERROR_MESSAGES[code]?.message ?? message ?? UNKNOWN.message;
}

/** How the UI should react — code first, then the HTTP status. */
export function getProfilesErrorUiState(error: unknown): ProfilesErrorUiState {
  const { code } = getProfilesApiError(error);
  const known = PROFILES_ERROR_MESSAGES[code]?.ui;
  if (known) return known;
  switch (getProfilesErrorStatus(error)) {
    case 401:
      return "auth";
    case 403:
      return "permission";
    case 404:
      return "not_found";
    case 409:
      return "conflict";
    case 400:
    case 422:
      return "validation";
    default:
      return "unknown";
  }
}

/**
 * True when the actor holds no role binding carrying the endpoint's key. The
 * expected outcome for an ordinary employee on anything outside `/me/*`, so
 * surfaces should render an explanation and stay usable rather than erroring.
 */
export function isProfilesPermissionDenied(error: unknown): boolean {
  return getProfilesErrorUiState(error) === "permission";
}

/**
 * True when the subject has no profile in this context. On `/me/`, this means
 * HR has not created one — the subject cannot create their own, so route them
 * to an administrator rather than an empty editor.
 */
export function isProfileNotFound(error: unknown): boolean {
  return getProfilesErrorUiState(error) === "not_found";
}

/** True when the actor holds several memberships and must pick one. */
export function isProfileContextRequired(error: unknown): boolean {
  return getProfilesErrorUiState(error) === "context_required";
}

/** True when a verified record refused an in-place edit. */
export function isProfileVerifiedFieldLocked(error: unknown): boolean {
  return (
    getProfilesApiError(error).code === "PROFILES_PROFILE_VERIFIED_FIELD_LOCKED"
  );
}
