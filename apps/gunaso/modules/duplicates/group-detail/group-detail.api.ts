import {
  closeGroupFixture,
  editGroupFixture,
  getEventsFixture,
  getGroupByCodeFixture,
  getMembershipsFixture,
  linkMemberFixture,
  setUnderReviewFixture,
  unlinkMembershipFixture,
} from "./group-detail.fixtures";
import type {
  DuplicateGroup,
  GroupEditValues,
  GroupEvent,
  GroupMembership,
} from "./group-detail.types";

/**
 * The duplicate group's API layer — the integration seam for this screen.
 *
 * **Grouping records that these complaints describe one incident. Each keeps
 * its own complaint id, complainant, attachments, timeline and tracking
 * credential — and each is still worked on its own.** Nothing here combines
 * or removes a complaint; every function below either reads the group, edits the
 * group's own title/summary/status, or changes one membership row. None of
 * them ever touches a complaint record.
 *
 * No mock server and no artificial latency — the same choice `workspace.api.ts`
 * makes.
 *
 * ## Going live
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * const res = await api.get(`/duplicates/groups/${id}/`);
 * ```
 *
 * Then remove `group-detail.fixtures.ts`.
 *
 * ## The lookup the route forces
 *
 * The route only knows the group's `code` (`DG-2083-02W5AT`), so
 * `fetchGroupByCode` is the one call keyed on it. Every nested endpoint —
 * `members/`, `events/`, `close/`, `status/`, and the membership-level
 * `unlink/` — is addressed by the opaque `id` the first response carries.
 * Fetch the group before fetching anything else.
 */

/** `GET /duplicates/groups/{code}/` — resolves `code → id` and returns the
 * group's own fields. Memberships and events are separate requests. */
export async function fetchGroupByCode(code: string): Promise<DuplicateGroup> {
  const detail = getGroupByCodeFixture(code);
  const { memberships: _memberships, events: _events, ...group } = detail;
  return group;
}

/** `GET /duplicates/groups/{id}/members/` — every membership, current and
 * historical. The "current members" table filters this to `linked`; the
 * history table filters it to everything else. */
export async function fetchMemberships(
  groupId: string,
): Promise<GroupMembership[]> {
  return getMembershipsFixture(groupId);
}

/** `GET /duplicates/groups/{id}/events/` — the append-only trail. */
export async function fetchEvents(groupId: string): Promise<GroupEvent[]> {
  return getEventsFixture(groupId);
}

/** `PATCH /duplicates/groups/{id}/` — title and summary only. Nothing else
 * about the group is editable through this call. */
export async function editGroup(
  groupId: string,
  values: GroupEditValues,
): Promise<DuplicateGroup> {
  return editGroupFixture(groupId, values);
}

/**
 * `POST /duplicates/groups/{id}/status/` — move to `under_review`.
 *
 * The only status this screen ever sends. `split` is set by an administrator
 * in the console; there is no path from this function to it.
 */
export async function moveToUnderReview(
  groupId: string,
): Promise<DuplicateGroup> {
  return setUnderReviewFixture(groupId);
}

/** `POST /duplicates/groups/{id}/close/` — always with a reason. Stops the
 * group accepting new members; every existing membership is left untouched. */
export async function closeGroup(
  groupId: string,
  reason: string,
): Promise<DuplicateGroup> {
  return closeGroupFixture(groupId, reason);
}

/**
 * `POST /duplicates/memberships/{id}/unlink/` — always with a reason.
 *
 * Keyed by `membershipId`, not `complaintId` — see `MembershipStatus` in
 * `group-detail.types.ts` for why re-linking later would otherwise collide
 * with a stale id. The row is kept and moves into the history table; nothing
 * is removed.
 */
export async function unlinkMembership(
  groupId: string,
  membershipId: string,
  reason: string,
): Promise<GroupMembership> {
  return unlinkMembershipFixture(groupId, membershipId, reason);
}

/**
 * `POST /duplicates/groups/{id}/members/` — link another complaint.
 *
 * A closed group refuses this outright — closing stops new members, which is
 * the one thing closing actually does. The real endpoint would answer 409;
 * this fixture stand-in raises the same case so the call site's error
 * handling is exercised identically either way.
 */
export async function linkMember(
  groupId: string,
  publicId: string,
  isGroupClosed: boolean,
): Promise<GroupMembership> {
  if (isGroupClosed) {
    throw new Error("This group is closed and is not accepting new members.");
  }
  return linkMemberFixture(groupId, publicId);
}
