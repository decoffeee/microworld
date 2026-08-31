/**
 * Frozen shared contract for the backend `profiles` domain (79 endpoints,
 * backend v1.3.0). Imported by every profiles surface — onboarding, /profile,
 * /directory, and the avatars scattered across cases, tasks and the dashboard —
 * so DTOs / enums / query keys / error handling / reads / commands / mutations
 * are defined once. See `apps/mintflow/docs/api-contracts/profiles.md` for the
 * digest this traces to.
 *
 * Two facts about this domain that every consumer has to know:
 *
 * - **`/me/*` is ownership-authorized; nothing else is.** Reading your own
 *   profile and editing your own biography need no permission provisioning.
 *   Every name, photo and section write goes through the permission engine
 *   with an admin key, at organization or global scope only — so a `403` is a
 *   routine, explainable state rather than a failure.
 * - **Photos are authenticated bytes, not a URL.** Always render through
 *   `usePhotoObjectUrl`; a bare `<img src={image_url}>` 401s.
 */

export * from "./enums";
export * from "./types";
export * from "./queryKeys";
export * from "./errors";
export * from "./mappers";
export * from "./api";
export * from "./commands";
export * from "./mutations";
export * from "./photos";
