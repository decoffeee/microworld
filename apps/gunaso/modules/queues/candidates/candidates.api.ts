import {
  acceptCandidateFixture,
  listCandidatesFixture,
  rejectCandidateFixture,
} from "./candidates.fixtures";
import type { DuplicateCandidate } from "./candidates.types";

/**
 * The duplicate-candidate queue's API layer — and the whole integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated: the hooks, the cards,
 * and the loading / error / empty / decided states are all wired for live
 * endpoints.
 *
 * There is deliberately **no mock server and no artificial latency** — see
 * `dashboard.api.ts` for the reasoning this mirrors.
 *
 * ## Going live
 *
 * Three endpoints, all under the duplicates resource. When they exist:
 *
 * ```ts
 * import { api } from "@/lib/api";
 *
 * export async function fetchDuplicateCandidates() {
 *   const { data } = await api.get<DuplicateCandidate[]>(CANDIDATES_ENDPOINT);
 *   return data;
 * }
 *
 * export async function acceptDuplicateCandidate(id: string) {
 *   const { data } = await api.post<DuplicateCandidate>(acceptEndpoint(id));
 *   return data;
 * }
 *
 * export async function rejectDuplicateCandidate(id: string, reason: string) {
 *   const { data } = await api.post<DuplicateCandidate>(rejectEndpoint(id), {
 *     reason,
 *   });
 *   return data;
 * }
 * ```
 *
 * The `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again here. Then delete
 * `candidates.fixtures.ts` and this comment.
 */

/** `GET /api/v1/duplicates/candidates/` */
export const CANDIDATES_ENDPOINT = "/api/v1/duplicates/candidates/";

/** `POST /api/v1/duplicates/candidates/{id}/accept/` */
export function acceptEndpoint(id: string): string {
  return `/api/v1/duplicates/candidates/${id}/accept/`;
}

/** `POST /api/v1/duplicates/candidates/{id}/reject/` */
export function rejectEndpoint(id: string): string {
  return `/api/v1/duplicates/candidates/${id}/reject/`;
}

/** Every candidate a person may still need to weigh in on, plus already-decided ones. */
export async function fetchDuplicateCandidates(): Promise<
  DuplicateCandidate[]
> {
  return listCandidatesFixture();
}

/**
 * Same incident — link. Creates the group if one does not yet exist and links
 * both complaints to it. Neither complaint is altered, merged, or deleted —
 * both keep their own Complaint ID, complainant, attachments, timeline and
 * tracking credential.
 */
export async function acceptDuplicateCandidate(
  id: string,
): Promise<DuplicateCandidate> {
  return acceptCandidateFixture(id);
}

/** Different — reject with a reason. Dismisses the pairing; neither complaint is touched. */
export async function rejectDuplicateCandidate(
  id: string,
  reason: string,
): Promise<DuplicateCandidate> {
  return rejectCandidateFixture(id, reason);
}
