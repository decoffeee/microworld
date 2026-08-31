import type { ComplaintStatus } from "@/modules/core/registry";

import {
  changeStatusFixture,
  getComplaintFixture,
  updateStaffSummaryFixture,
} from "./workspace.fixtures";
import type { ComplaintRecord } from "./workspace.types";

/**
 * The workspace's API layer — and the integration seam for every tab.
 *
 * All seven tabs read one complaint through `fetchComplaint`, so the header,
 * the tab badges and each tab's own content can never disagree about the record
 * they are describing. Tabs that need *more* than the complaint (attachments,
 * the forwarding log, the history feeds) own their own `.api.ts` and call it
 * alongside this one.
 *
 * No mock server and no artificial latency, the same choice `dashboard.api.ts`
 * and `registry.api.ts` make: a fake delay would make the loading states look
 * better than they will behave.
 *
 * ## Going live
 *
 * ```ts
 * import { createResourceApi } from "@peppermint/admin";
 * import { api } from "@/lib/api";
 *
 * const complaints = createResourceApi<ComplaintRecord>({
 *   client: api,
 *   basePath: "/complaints/",
 * });
 * ```
 *
 * Then delete `workspace.fixtures.ts`.
 *
 * ## Two things the swap must preserve
 *
 * **A 404 is an answer, not an error.** A soft-deleted complaint returns 404 to
 * staff — deletion is never disclosed to them — and so does an id that never
 * existed. The two are indistinguishable on purpose, and the UI must render the
 * same not-found state for both rather than trying to tell them apart.
 *
 * **`PATCH` means two different things.** Before registration a draft is freely
 * editable and writes no revision rows. After it, the staff summary is the only
 * field the endpoint accepts, it requires a reason, and everything else is an
 * administrator correction on a different endpoint entirely. Branch on
 * `isRegistered`, never on `status`.
 */

/** `GET /complaints/{id}/` */
export async function fetchComplaint(id: string): Promise<ComplaintRecord> {
  return getComplaintFixture(id);
}

/**
 * `PATCH /complaints/{id}/` — the staff summary, after registration.
 *
 * The reason is mandatory and lands in the field-revision trail. Re-submitting
 * the value already stored writes nothing at all: the backend compares first,
 * so an accidental save does not fill the history with empty rows.
 */
export async function updateStaffSummary(
  id: string,
  summary: string,
  reason: string,
): Promise<ComplaintRecord> {
  void reason;
  return updateStaffSummaryFixture(id, summary);
}

/**
 * `POST /complaints/{id}/status/`
 *
 * The endpoint accepts the *full* status vocabulary on purpose, so it can reply
 * `COMPLAINTS_STATUS_NOT_AVAILABLE` naming the correct endpoint rather than a
 * generic validation error. That is a server courtesy, not a licence — this
 * client only ever sends a move `availableStatusMoves` produced.
 */
export async function changeStatus(
  id: string,
  to: ComplaintStatus,
  reason: string,
): Promise<ComplaintRecord> {
  void reason;
  return changeStatusFixture(id, to);
}

/** `POST /complaints/{id}/close/` — always with a reason. */
export async function closeComplaint(
  id: string,
  reason: string,
): Promise<ComplaintRecord> {
  void reason;
  return changeStatusFixture(id, "closed");
}

/** `POST /complaints/{id}/reopen/` — always with a reason. */
export async function reopenComplaint(
  id: string,
  reason: string,
): Promise<ComplaintRecord> {
  void reason;
  return changeStatusFixture(id, "reopened");
}
