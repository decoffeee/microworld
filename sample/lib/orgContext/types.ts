/**
 * Organization context — which organization the signed-in actor is currently
 * acting within.
 *
 * mintflow has never had this. It was listed as Gap 4 in `docs/GAPS.md`: case
 * creation, assignment and routing were all deferred because the client had no
 * way to resolve the actor's organization or units. `documents` and the
 * profiles directory both hard-require an organization id on every call, so
 * this stops being deferrable.
 *
 * Two independent sources answer it, and they answer slightly different
 * questions:
 *
 * - `GET /profiles/me/contexts/` — organizations the actor has a **profile**
 *   in. Ownership-authorized, so it always works. Preferred, because it also
 *   carries the profile id every profiles call needs.
 * - `GET /organization/memberships/mine/` — organizations the actor is a
 *   **member** of. Broader: a member with no profile yet appears here and not
 *   in contexts, which is exactly the state a new employee is in before HR
 *   creates their profile.
 */

/** Membership lifecycle, from `organization/constants.py` `MembershipStatus`. */
export const MEMBERSHIP_STATUS = [
  "invited",
  "active",
  "inactive",
  "suspended",
  "transferred",
  "ended",
  "archived",
] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUS)[number];

/** `organization` is a bare UUID — the name has to be resolved separately. */
export interface MyMembership {
  id: string;
  organization: string;
  user: string;
  employee_code: string;
  membership_status: MembershipStatus;
  joined_at: string | null;
  ended_at: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

/** Minimal organization shape for naming a context. */
export interface OrgContextOrganization {
  id: string;
  name_np: string;
  name_en: string;
  code: string;
}

/**
 * One organization the actor can act within, with everything a caller needs to
 * scope a request or render a picker entry.
 */
export interface OrgContext {
  organizationId: string;
  /** Resolved display name; falls back to the code, then the raw id. */
  label: string;
  nameNp: string;
  nameEn: string;
  code: string;
  membershipId: string | null;
  membershipStatus: MembershipStatus | null;
  /**
   * `null` when the actor is a member here but HR has not created their
   * profile. Profiles surfaces must route to a "contact your administrator"
   * state rather than an empty editor — the subject cannot create their own.
   */
  profileId: string | null;
  /** From the profile summary; `null` without a profile. */
  completionPercentage: number | null;
}

export interface OrgContextState {
  contexts: OrgContext[];
  /** The resolved active context, or `null` when one must still be chosen. */
  active: OrgContext | null;
  /** Convenience for the many call sites that only need the id. */
  organizationId: string | null;
  isLoading: boolean;
  isError: boolean;
  /**
   * True when the actor belongs to more than one organization and has not
   * picked. Surfaces should render the picker rather than guessing — the
   * backend never defaults to "the caller's organization".
   */
  needsSelection: boolean;
  /** True when the actor belongs to no organization at all. */
  isEmpty: boolean;
  setActive: (organizationId: string) => void;
  refetch: () => void;
}
