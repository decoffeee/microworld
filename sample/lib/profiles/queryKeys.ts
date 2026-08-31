/**
 * Array-form React Query keys for the profiles domain, matching `workKeys`.
 *
 * The shape here is load-bearing in a way the other domains' keys are not,
 * because **three of these reads write to the audit trail when they run**:
 *
 * - `GET /{id}/history/` and `GET /{id}/access-events/` each append a
 *   `history_view` event (`profiles/views.py:386,408`)
 * - the `emergency-contacts` list appends a `restricted_view` event
 *   (`views.py:754`)
 * - a photo byte fetch appends a `DocumentAccessEvent` on the documents side
 *
 * React Query invalidates by key **prefix**, so nesting those under the same
 * parent as the profile detail would mean any write — saving a skill, say —
 * refetches every one of them that happens to be mounted, and records a
 * restricted-data read by someone who did nothing of the kind. So they sit in
 * their own top-level namespaces that no write key prefixes. Audited reads are
 * invalidated explicitly, by the one action that should cause them, or not at
 * all.
 *
 * Paginated reads carry their page in the key. Omitting it makes page 2 collide
 * with page 1: React Query serves the cached first page, may not refetch at
 * all, and then overwrites page 1's entry when it does.
 */

import type {
  DirectoryParams,
  ProfileListParams,
  SectionSegment,
} from "./types";

/** Page arguments shared by every paginated read in this domain. */
export interface PageParams {
  page?: number;
  page_size?: number;
}

const pageKey = (params?: PageParams) => params ?? {};

export const profileKeys = {
  all: ["profiles"] as const,

  /* ── Self-service ─────────────────────────────────────────────────────────
     Keyed by organization, since `?organization` selects which membership's
     profile comes back. */
  me: () => [...profileKeys.all, "me"] as const,
  meProfile: (organization?: string) =>
    [...profileKeys.me(), "profile", organization ?? null] as const,
  meContexts: () => [...profileKeys.me(), "contexts"] as const,
  meCompletion: (organization?: string) =>
    [...profileKeys.me(), "completion", organization ?? null] as const,

  /* ── Administrative ─────────────────────────────────────────────────────── */
  profiles: () => [...profileKeys.all, "profile"] as const,
  profileList: (params: ProfileListParams) =>
    [...profileKeys.profiles(), "list", params] as const,
  profile: (profileId: string) =>
    [...profileKeys.profiles(), "detail", profileId] as const,
  profileCompletion: (profileId: string) =>
    [...profileKeys.profile(profileId), "completion"] as const,
  names: (profileId: string, params?: PageParams) =>
    [...profileKeys.profile(profileId), "names", pageKey(params)] as const,
  name: (profileId: string, nameId: string) =>
    [...profileKeys.profile(profileId), "name", nameId] as const,
  /** Metadata only — cheap, unaudited, and safe under the profile prefix. */
  currentPhoto: (profileId: string) =>
    [...profileKeys.profile(profileId), "photo", "current"] as const,

  /* ── Sections ─────────────────────────────────────────────────────────────
     Deliberately OUTSIDE `profiles()`. `emergency-contacts` audits every list
     read, so it must not be swept up by an unrelated write's invalidation. */
  sections: () => [...profileKeys.all, "section"] as const,
  section: (profileId: string, segment: SectionSegment, params?: PageParams) =>
    [...profileKeys.sections(), profileId, segment, pageKey(params)] as const,
  sectionItem: (profileId: string, segment: SectionSegment, itemId: string) =>
    [...profileKeys.sections(), profileId, segment, "item", itemId] as const,

  /* ── Audited reads ────────────────────────────────────────────────────────
     Their own namespace so nothing invalidates them incidentally. Fetch only
     from an explicit user action; never prefetch, never `refetchInterval`. */
  audited: () => [...profileKeys.all, "audited"] as const,
  profileHistory: (profileId: string, params?: PageParams) =>
    [...profileKeys.audited(), "history", profileId, pageKey(params)] as const,
  profileAccessEvents: (profileId: string, params?: PageParams) =>
    [
      ...profileKeys.audited(),
      "access-events",
      profileId,
      pageKey(params),
    ] as const,

  /**
   * Photo bytes. Outside the profile prefix because each fetch records a
   * retrieval on the document's access trail — a page of avatars re-fetching
   * because someone saved a skill would be audit noise attributed to them.
   * Keyed by photo id so a superseded photo's object URL is never reused.
   */
  photoBytes: (profileId: string, photoId: string) =>
    [...profileKeys.all, "photo-bytes", profileId, photoId] as const,

  /**
   * `/me/history/` does NOT audit — `SelfHistoryView` never calls
   * `record_profile_access`, unlike its administrative counterpart. Kept under
   * `me()` and free to refetch.
   */
  meHistory: (organization?: string, params?: PageParams) =>
    [
      ...profileKeys.me(),
      "history",
      organization ?? null,
      pageKey(params),
    ] as const,

  /* ── Directory ────────────────────────────────────────────────────────── */
  directory: () => [...profileKeys.all, "directory"] as const,
  directoryList: (params: DirectoryParams) =>
    [...profileKeys.directory(), "list", params] as const,
  directoryDetail: (profileId: string, organization: string) =>
    [...profileKeys.directory(), "detail", profileId, organization] as const,
};
