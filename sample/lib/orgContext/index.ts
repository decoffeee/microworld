/**
 * Organization context — which organization the signed-in actor is acting in.
 *
 * `documents` and the profiles directory both hard-require an organization id
 * on every call and the backend never infers one, so this resolves it once for
 * the whole app. Closes the infrastructure half of `docs/GAPS.md` Gap 4.
 *
 * Consumers read `useOrgContext()` for the full state (including the picker
 * case) or `useOrganizationId()` when they only need the id — and must gate
 * their queries on it, since it is `null` while loading or while a
 * multi-organization actor has yet to choose.
 */

export * from "./types";
export * from "./queryKeys";
export * from "./api";
export * from "./orgContext.store";
export * from "./useOrgContext";
