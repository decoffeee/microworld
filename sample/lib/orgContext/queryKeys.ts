/**
 * Query keys for the organization-context reads. Array-form, matching
 * `workKeys` / `profileKeys` / `documentKeys`.
 *
 * The profile-contexts read is keyed under `profileKeys.meContexts()` rather
 * than here, so a profile write invalidates it through the profiles layer
 * without this module having to know about that.
 */

export const orgContextKeys = {
  all: ["org-context"] as const,
  memberships: (status: string | null) =>
    [...orgContextKeys.all, "memberships", status] as const,
  organizations: () => [...orgContextKeys.all, "organizations"] as const,
};
