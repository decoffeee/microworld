"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys, useAppMutation } from "@peppermint/admin";

import {
  acceptDuplicateCandidate,
  fetchDuplicateCandidates,
  rejectDuplicateCandidate,
} from "./candidates.api";
import type {
  DuplicateCandidate,
  RejectCandidateVariables,
} from "./candidates.types";

/**
 * Query keys and the one read plus two decisions behind the queue.
 *
 * Array-form keys from the framework factory, so `candidateKeys.lists()`
 * invalidates the whole queue after either decision — see
 * `usage-doc/admin/primitives.md`. There is only one list variant (no
 * server-side filter on this queue), so `.list()` is never called with params.
 *
 * **Directional uniqueness is the server's rule, not this hook's.** A→B and
 * B→A may both be `pending` candidates at once (`states.md`, `Candidate` note);
 * this module reads whatever the endpoint returns and must not collapse two
 * rows that share the same two complaint ids in either order.
 */
export const candidateKeys = createQueryKeys("duplicate-candidates");

/** Every duplicate candidate — pending and already-decided alike. */
export function useDuplicateCandidates() {
  return useQuery<DuplicateCandidate[]>({
    queryKey: candidateKeys.lists(),
    queryFn: fetchDuplicateCandidates,
  });
}

/**
 * Same incident — link. Reversible (an unlink later keeps the membership row,
 * marked unlinked — `states.md`), which is why this is a plain confirm rather
 * than a reason-gated one.
 */
export function useAcceptCandidate() {
  return useAppMutation<DuplicateCandidate, unknown, string>({
    mutationFn: (id) => acceptDuplicateCandidate(id),
    successMessage:
      "Linked. Both complaints keep their own record — nothing was combined or removed.",
    invalidateKeys: [candidateKeys.lists()],
  });
}

/** Different — reject with a reason. Terminal; a rejected candidate does not return to pending. */
export function useRejectCandidate() {
  return useAppMutation<DuplicateCandidate, unknown, RejectCandidateVariables>({
    mutationFn: ({ id, reason }) => rejectDuplicateCandidate(id, reason),
    successMessage: "Rejected. Both complaints stay as they were.",
    invalidateKeys: [candidateKeys.lists()],
  });
}
