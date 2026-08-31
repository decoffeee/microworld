import {
  createComplaintFixture,
  getComplaintFixture,
  listComplaintsFixture,
  patchComplaintFixture,
  registerComplaintFixture,
} from "./registry.fixtures";
import type {
  ComplaintDetail,
  ComplaintFormValues,
  ComplaintListParams,
  ComplaintListResult,
  RegisterResult,
} from "./registry.types";

/**
 * The registry's API layer — and the whole integration seam.
 *
 * This is the real function the hook calls; only its body is stubbed. Nothing
 * above this file knows the data is fabricated: the hook, the columns, and the
 * loading / error / empty / no-results states are all wired for a live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the same
 * choice `dashboard.api.ts` makes, for the same reason. A fake delay would make
 * the loading states look better than they will behave.
 *
 * ## Going live
 *
 * Unlike the dashboard, this *is* a REST collection, so `createResourceApi` from
 * `@peppermint/admin` applies and should replace this file rather than being
 * bolted beside it:
 *
 * ```ts
 * import { createResourceApi } from "@peppermint/admin";
 * import { api } from "@/lib/api";
 *
 * export const complaintsApi = createResourceApi<Complaint>({
 *   client: api,
 *   basePath: COMPLAINTS_ENDPOINT,
 * });
 * ```
 *
 * It brings the `meta.count → total` remap and DRF `ordering` with it. The
 * `{ success, data, meta }` envelope is already unwrapped by the configured
 * instance in `lib/api.ts` — do not unwrap it again. Then delete
 * `registry.fixtures.ts` and this comment.
 *
 * **One filter, one value.** UC-003 is explicit that the enum filters take a
 * single value each. A multi-status view is several requests merged on the
 * client, never `?status=a&status=b` — do not "improve" the param builder into
 * emitting lists.
 */

/** `GET /complaints/?page=1&page_size=20&status=registered` */
export const COMPLAINTS_ENDPOINT = "/complaints/";

/** One page of the registry, newest first. */
export async function fetchComplaints(
  params: ComplaintListParams,
): Promise<ComplaintListResult> {
  return listComplaintsFixture(params);
}

/** `GET /complaints/{id}/` */
export async function fetchComplaint(id: string): Promise<ComplaintDetail> {
  return getComplaintFixture(id);
}

/** `POST /complaints/` — creates the draft. Returns the new id. */
export async function createComplaintDraft(
  values: ComplaintFormValues,
): Promise<ComplaintDetail> {
  return createComplaintFixture(values);
}

/**
 * `PATCH /complaints/{id}/`
 *
 * Drafts are freely editable and write no revision rows, so this needs no
 * reason. That stops being true once the complaint is registered: from then on
 * only the staff summary is accepted, and everything else is an administrator
 * correction (UC-002 postconditions).
 */
export async function patchComplaintDraft(
  id: string,
  values: Partial<ComplaintFormValues>,
): Promise<ComplaintDetail> {
  return patchComplaintFixture(id, values);
}

/**
 * `POST /complaints/{id}/register/` — the irreversible step.
 *
 * **This call is not idempotent and has no safe retry.** It mints the public ID,
 * freezes the content, and returns the tracking credential in a response that
 * will never be produced again — no endpoint reissues or recovers it.
 *
 * Three failures the caller must tell apart (UC-002 sequence):
 *
 * - `already_registered` — someone else got there first, and the credential went
 *   to *that* caller. Reload; never retry.
 * - `rate_limited` — 60/h. The draft is untouched; wait.
 * - `unknown` — a timeout says nothing about whether it succeeded. Re-read the
 *   complaint. If it registered, the credential is gone and that is an incident,
 *   not something to paper over with a retry.
 */
export async function registerComplaint(id: string): Promise<RegisterResult> {
  return registerComplaintFixture(id);
}
