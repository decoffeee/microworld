import {
  getComplaintGroupFixture,
  listGroupEventsFixture,
  listGroupMembersFixture,
  listSuggestedMatchesFixture,
  queueCandidateFixture,
  searchGroupsFixture,
  unlinkMembershipFixture,
} from "./duplicates.fixtures";
import type {
  DuplicateGroupSummary,
  GroupSearchResult,
  MembershipEvent,
  DuplicateMembership,
  SuggestedMatch,
} from "./duplicates.types";

/**
 * The Duplicates tab's API layer — and the integration seam for this page.
 *
 * These are the real functions the hooks call; only their bodies are
 * stubbed. Nothing above this file knows the data is fabricated: the hooks,
 * the tables, and the loading / error / empty states are all wired for live
 * endpoints.
 *
 * No mock server and no artificial latency — the same choice
 * `workspace.api.ts` and `candidates.api.ts` make.
 *
 * ## Going live
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchComplaintGroup(id: string) {
 *   const { data } = await api.get<DuplicateGroupSummary | null>(
 *     `/api/v1/duplicates/complaints/${id}/`,
 *   );
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the
 * configured instance in `lib/api.ts` — do not unwrap it again here. Then
 * delete `duplicates.fixtures.ts` and this comment.
 *
 * ## Two things the swap must preserve
 *
 * **Grouping is not merging.** No endpoint here ever combines two complaints
 * into one, and no endpoint deletes a complaint or a membership. An unlink
 * writes a new event; it does not remove the row it is about.
 *
 * **Suggestions and search are two different reads.** Suggestions
 * (`fetchSuggestedMatches`) are pulled by an explicit button and must never
 * fire on a keystroke; group search (`searchGroups`) is a lookup the operator
 * drives themselves. Both are read-only — neither one links anything by
 * itself.
 */

/** `GET /api/v1/duplicates/complaints/{id}/` */
export async function fetchComplaintGroup(
  id: string,
): Promise<DuplicateGroupSummary | null> {
  return getComplaintGroupFixture(id);
}

/** `GET /api/v1/duplicates/groups/{id}/members/` — Table 1. */
export async function fetchGroupMembers(
  groupCode: string,
): Promise<DuplicateMembership[]> {
  return listGroupMembersFixture(groupCode);
}

/** `GET /api/v1/duplicates/groups/{id}/events/` — Table 2, the append-only trail. */
export async function fetchGroupEvents(
  groupCode: string,
): Promise<MembershipEvent[]> {
  return listGroupEventsFixture(groupCode);
}

/**
 * `POST /api/v1/duplicates/memberships/{id}/unlink/`
 *
 * Always with a reason. Keyed on `membershipId`, never `complaintId` — see
 * `duplicates.types.ts`. The membership stays on record, moved from Table 1
 * into Table 2.
 */
export async function unlinkMembership(
  membershipId: string,
  reason: string,
): Promise<void> {
  unlinkMembershipFixture(membershipId, reason);
}

/**
 * `GET /api/v1/duplicates/suggestions/?complaint={id}`
 *
 * Only ever called from an explicit "find suggested matches" action — see
 * `useSuggestedMatches`'s `enabled: false` in `duplicates.hooks.ts`.
 */
export async function fetchSuggestedMatches(
  complaintId: string,
): Promise<SuggestedMatch[]> {
  return listSuggestedMatchesFixture(complaintId);
}

/** `GET /api/v1/duplicates/groups/?search={query}` */
export async function searchGroups(
  query: string,
): Promise<GroupSearchResult[]> {
  return searchGroupsFixture(query);
}

/**
 * `POST /api/v1/duplicates/candidates/`
 *
 * Queues a pairing for review in the duplicate-candidate queue — it does not
 * link anything itself. Linking only ever happens through that queue's own
 * accept action (`candidates.api.ts`).
 */
export async function queueCandidate(
  complaintId: string,
  suggestedComplaintId: string,
): Promise<{ queued: true }> {
  return queueCandidateFixture(complaintId, suggestedComplaintId);
}
