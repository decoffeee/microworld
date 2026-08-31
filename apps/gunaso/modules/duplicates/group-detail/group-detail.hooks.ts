"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQueries, useQuery } from "@tanstack/react-query";

import {
  closeGroup,
  editGroup,
  fetchEvents,
  fetchGroupByCode,
  fetchMemberships,
  linkMember,
  moveToUnderReview,
  unlinkMembership,
} from "./group-detail.api";
import type { DuplicateGroup, GroupEditValues } from "./group-detail.types";

/**
 * Array-form keys, so `groupKeys.all` invalidates every read of this group at
 * once — see `usage-doc/admin/primitives.md`.
 */
export const groupKeys = createQueryKeys("duplicate-group");

/**
 * The group, keyed by its human-facing `code` — the route only knows that.
 *
 * `retry: false`: the failure that matters is a 404 (a code that never
 * existed, or one whose group the console has since removed from this
 * screen's reach), and retrying a 404 three times only delays the not-found
 * state.
 */
export function useGroup(code: string) {
  return useQuery({
    queryKey: groupKeys.detail(code),
    queryFn: () => fetchGroupByCode(code),
    retry: false,
  });
}

/**
 * Memberships and events, both addressed by the group's opaque `id` — which
 * only exists once `useGroup` has resolved. `enabled` gates both on that, so
 * neither fires against an `id` that doesn't exist yet.
 *
 * Combined with `useQueries` (not two separate `useQuery` calls) so the
 * component reads one `isLoading` / `isError` for "the rest of the page",
 * distinct from the group header's own loading state.
 */
export function useGroupMembershipsAndEvents(groupId: string | undefined) {
  const [memberships, events] = useQueries({
    queries: [
      {
        queryKey: groupId ? groupKeys.list({ groupId, part: "members" }) : [],
        queryFn: () => fetchMemberships(groupId as string),
        enabled: Boolean(groupId),
      },
      {
        queryKey: groupId ? groupKeys.list({ groupId, part: "events" }) : [],
        queryFn: () => fetchEvents(groupId as string),
        enabled: Boolean(groupId),
      },
    ],
  });

  return {
    memberships: memberships.data ?? [],
    events: events.data ?? [],
    isLoading: memberships.isLoading || events.isLoading,
    isError: memberships.isError || events.isError,
    refetch: () => {
      void memberships.refetch();
      void events.refetch();
    },
  };
}

/** Invalidates everything this screen reads for one group — the group header,
 * its memberships and its events all move together after any mutation. */
function invalidateGroup(code: string, groupId: string) {
  return [
    groupKeys.detail(code),
    groupKeys.list({ groupId, part: "members" }),
    groupKeys.list({ groupId, part: "events" }),
  ];
}

export function useEditGroup(code: string, groupId: string) {
  return useAppMutation({
    mutationFn: (values: GroupEditValues) => editGroup(groupId, values),
    successMessage: "Title and summary updated.",
    invalidateKeys: invalidateGroup(code, groupId),
  });
}

export function useMoveToUnderReview(code: string, groupId: string) {
  return useAppMutation({
    mutationFn: () => moveToUnderReview(groupId),
    successMessage: "Moved to under review.",
    invalidateKeys: invalidateGroup(code, groupId),
  });
}

export function useCloseGroup(code: string, groupId: string) {
  return useAppMutation({
    mutationFn: (reason: string) => closeGroup(groupId, reason),
    successMessage:
      "Group closed. Every linked complaint is still linked and still worked on its own.",
    invalidateKeys: invalidateGroup(code, groupId),
  });
}

/**
 * Unlink one membership.
 *
 * Keyed on `membershipId` in the mutation's own variables — never on
 * `complaintId` — because a later re-link of the same complaint produces a
 * *new* membership id, and a mutation still watching the old one would be
 * watching a row that can never change again.
 */
export function useUnlinkMembership(code: string, groupId: string) {
  return useAppMutation({
    mutationFn: ({
      membershipId,
      reason,
    }: {
      membershipId: string;
      reason: string;
    }) => unlinkMembership(groupId, membershipId, reason),
    successMessage:
      "Unlinked. The complaint keeps its own id and moves to the history below.",
    invalidateKeys: invalidateGroup(code, groupId),
  });
}

export function useLinkMember(
  code: string,
  groupId: string,
  group: DuplicateGroup | undefined,
) {
  return useAppMutation({
    mutationFn: (publicId: string) =>
      linkMember(groupId, publicId, group?.status === "closed"),
    successMessage: "Linked. It keeps its own id, complainant and timeline.",
    invalidateKeys: invalidateGroup(code, groupId),
  });
}
