"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  fetchComplaintGroup,
  fetchGroupEvents,
  fetchGroupMembers,
  fetchSuggestedMatches,
  queueCandidate,
  searchGroups,
  unlinkMembership,
} from "./duplicates.api";
import type {
  QueueCandidateVariables,
  UnlinkMembershipVariables,
} from "./duplicates.types";

/**
 * One array-form key factory covering every read this tab makes, distinguished
 * by a `scope` field in the params object — see `usage-doc/admin/primitives.md`.
 * A dedicated factory per sub-resource would work too, but this page's five
 * reads are all facets of one question ("what does this complaint's duplicate
 * picture look like right now"), and one factory keeps that visible.
 */
export const duplicateKeys = createQueryKeys("duplicates");

/** The group-status card's read — the group this complaint belongs to, or `null`. */
export function useComplaintGroup(complaintId: string) {
  return useQuery({
    queryKey: duplicateKeys.detail(complaintId),
    queryFn: () => fetchComplaintGroup(complaintId),
  });
}

/** Table 1. Only meaningful once a group exists, so callers gate `groupCode` on `null`. */
export function useGroupMembers(groupCode: string | null) {
  return useQuery({
    queryKey: duplicateKeys.list({ scope: "members", groupCode }),
    queryFn: () => fetchGroupMembers(groupCode as string),
    enabled: groupCode !== null,
  });
}

/** Table 2 — the same group's append-only trail. */
export function useGroupEvents(groupCode: string | null) {
  return useQuery({
    queryKey: duplicateKeys.list({ scope: "events", groupCode }),
    queryFn: () => fetchGroupEvents(groupCode as string),
    enabled: groupCode !== null,
  });
}

/**
 * Suggested matches — requested explicitly, never on typing.
 *
 * `enabled: false` is the entire contract: mounting this hook issues no
 * request on its own. The side panel calls the returned `refetch` from a
 * button's `onClick`; that is the only path in this module that can ever
 * populate the list.
 */
export function useSuggestedMatches(complaintId: string) {
  return useQuery({
    queryKey: duplicateKeys.list({ scope: "suggestions", complaintId }),
    queryFn: () => fetchSuggestedMatches(complaintId),
    enabled: false,
  });
}

/**
 * Group search — also explicit, driven by the panel's submit rather than a
 * keystroke. Unlike suggestions this is an ordinary lookup rather than a
 * proposal, but firing it on every keystroke would still be fetching without
 * the operator having asked, so the same `enabled: false` + manual `refetch`
 * shape applies.
 */
export function useGroupSearch(query: string) {
  return useQuery({
    queryKey: duplicateKeys.list({ scope: "group-search", query }),
    queryFn: () => searchGroups(query),
    enabled: false,
  });
}

/**
 * Unlink — always reason-gated (`openReasonConfirmModal`, 10-character
 * floor). Invalidates both tables for this group: the row leaves Table 1 and
 * a new row appears in Table 2, in one visible move.
 */
export function useUnlinkMembership(groupCode: string) {
  return useAppMutation<void, unknown, UnlinkMembershipVariables>({
    mutationFn: ({ membershipId, reason }) =>
      unlinkMembership(membershipId, reason),
    successMessage:
      "Unlinked. The membership stays on record, moved into the history below.",
    invalidateKeys: [
      duplicateKeys.list({ scope: "members", groupCode }),
      duplicateKeys.list({ scope: "events", groupCode }),
    ],
  });
}

/**
 * Queue as a candidate — sends a suggested match to the duplicate-candidate
 * queue for a decision. Does **not** link anything itself; nothing here
 * changes either complaint's group membership.
 */
export function useQueueCandidate() {
  return useAppMutation<{ queued: true }, unknown, QueueCandidateVariables>({
    mutationFn: ({ complaintId, suggestedComplaintId }) =>
      queueCandidate(complaintId, suggestedComplaintId),
    successMessage:
      "Queued as a candidate. A decision is made from the duplicate-candidate queue, not here.",
  });
}
