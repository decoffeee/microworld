/**
 * Pure view-model helpers for the profiles domain. Date and pagination helpers
 * are NOT redeclared here — `toPage`, `formatGregorian`, `formatBs`,
 * `formatDatePair`, `localDateString` and `localDateOfIso` come from
 * `@/lib/work` and behave identically, since both domains sit on the same
 * `core` envelope and BS date block.
 *
 * Kept free of design tokens so it can be imported anywhere; badge colours stay
 * in each module's presentational layer.
 */

import {
  COMPLETION_GROUP_LABEL,
  SUBJECT_FILLABLE_COMPLETION_GROUPS,
  type CompletionGroup,
  type VerificationStatus,
} from "./enums";
import type {
  Completion,
  EmployeeProfileAdmin,
  EmployeeProfileDirectory,
  EmployeeProfileSelf,
  ProfileName,
} from "./types";

/**
 * The best human name for a profile, in preference order: the preferred
 * display name, then the primary name of the most identity-bearing type, then
 * any name at all. Never returns empty for a profile that has any name.
 */
export function resolveProfileName(
  profile: Pick<EmployeeProfileAdmin, "preferred_display_name" | "names">,
  locale: "en" | "np" = "en",
): string {
  if (profile.preferred_display_name) return profile.preferred_display_name;
  const primary = pickPrimaryName(profile.names);
  if (!primary) return "";
  return resolveNameText(primary, locale);
}

/**
 * The name a directory card should lead with. The directory shape carries a
 * pre-resolved `primary_name` rather than the full list.
 */
export function resolveDirectoryName(
  profile: EmployeeProfileDirectory,
  locale: "en" | "np" = "en",
): string {
  if (profile.preferred_display_name) return profile.preferred_display_name;
  const name = profile.primary_name;
  if (!name) return "";
  if (locale === "np") {
    return name.native_script_full_name || name.full_name;
  }
  return name.full_name || name.native_script_full_name;
}

/** Devanagari or Latin rendering of one name record, with a fallback. */
export function resolveNameText(
  name: ProfileName,
  locale: "en" | "np" = "en",
): string {
  if (locale === "np") {
    return (
      name.native_script_full_name ||
      name.full_name ||
      name.latin_transliteration
    );
  }
  return (
    name.full_name || name.latin_transliteration || name.native_script_full_name
  );
}

/**
 * The primary name to identify someone by.
 *
 * The order matters and is not a preference: it reproduces what the backend's
 * directory serializer resolves. `get_primary_name` takes the *first* primary
 * row in the allowed set, and `ProfileName.Meta.ordering` is
 * `["-is_primary", "name_type"]` — alphabetical on the type — so `legal` wins,
 * then `official_directory`, then `preferred`.
 *
 * Getting this backwards would have the directory card and the profile header
 * show different names for the same person, making a search result look like it
 * opened the wrong record.
 */
export function pickPrimaryName(names: ProfileName[]): ProfileName | null {
  if (names.length === 0) return null;
  const order: ProfileName["name_type"][] = [
    "legal",
    "official_directory",
    "preferred",
  ];
  for (const type of order) {
    const match = names.find((n) => n.is_primary && n.name_type === type);
    if (match) return match;
  }
  return names.find((n) => n.is_primary) ?? names[0];
}

/** The legal name specifically — the one onboarding collects and HR verifies. */
export function findLegalName(names: ProfileName[]): ProfileName | null {
  return (
    names.find((n) => n.name_type === "legal" && n.is_primary) ??
    names.find((n) => n.name_type === "legal") ??
    null
  );
}

/**
 * Completion restricted to what the subject can actually act on.
 *
 * `review_status` is satisfied only by HR stamping `last_reviewed_at`, so the
 * raw `completion_percentage` caps at 89% for a user who has filled in
 * everything available to them. Showing that as "89% complete, 1 remaining"
 * with no way to finish reads as a broken form. Every subject-facing surface —
 * the onboarding gate, the profile completion card — uses this instead.
 */
export interface SubjectCompletion {
  /** Percentage over the eight subject-fillable groups only. */
  percentage: number;
  completed: CompletionGroup[];
  /** Missing groups the subject can do something about. */
  missing: CompletionGroup[];
  /** True when `review_status` is the only thing left — HR's move, not theirs. */
  awaitingReview: boolean;
}

export function toSubjectCompletion(completion: Completion): SubjectCompletion {
  const fillable = new Set<CompletionGroup>(SUBJECT_FILLABLE_COMPLETION_GROUPS);
  const completed = completion.groups_completed.filter((g) => fillable.has(g));
  const missing = completion.groups_missing.filter((g) => fillable.has(g));
  const total = fillable.size;
  return {
    percentage: total === 0 ? 0 : Math.round((100 * completed.length) / total),
    completed,
    missing,
    awaitingReview:
      missing.length === 0 &&
      completion.groups_missing.includes("review_status"),
  };
}

/** Human copy for the groups still outstanding, in the backend's own order. */
export function describeMissingGroups(groups: CompletionGroup[]): string[] {
  return groups.map((group) => COMPLETION_GROUP_LABEL[group]);
}

/**
 * Whether saving this record will silently drop it back to `unverified`.
 *
 * Only `verified` does. Every backend revert path tests that value exactly
 * (`services.py:1226`, `:473`, `:564`) — `partially_verified` is never
 * reverted, so warning about it would talk a user out of a legitimate
 * correction that costs nothing.
 */
export function editRevertsVerification(status: VerificationStatus): boolean {
  return status === "verified";
}

/**
 * Whether an in-place edit will be refused outright rather than reverted.
 *
 * A verified **legal** name is locked: the backend answers `409
 * PROFILES_PROFILE_VERIFIED_FIELD_LOCKED` (`services.py:546-551`) instead of
 * accepting the edit and un-verifying it. Re-verification is the path, not
 * editing — so the control should be disabled with that explanation rather than
 * carrying a revert warning it will never honour.
 */
export function editIsLocked(
  name: Pick<ProfileName, "name_type" | "verification_status">,
): boolean {
  return name.name_type === "legal" && name.verification_status === "verified";
}

/**
 * Whether a profile accepts writes at all. An archived profile blocks every
 * write to itself and to all its section records, so the UI should present
 * read-only rather than letting a save fail.
 */
export function isProfileWritable(
  profile: Pick<EmployeeProfileAdmin | EmployeeProfileSelf, "profile_status">,
): boolean {
  return profile.profile_status !== "archived";
}
