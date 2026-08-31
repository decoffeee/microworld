"use client";

import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import type { ComplaintStatus } from "@/modules/core/registry";
// The deep path, not the module barrel: that barrel re-exports `ModuleRegistry`,
// whose columns import `@/components`, whose status menu imports this file. The
// keys live in `registry.hooks` with no such tail.
import { registryKeys } from "@/modules/core/registry/registry.hooks";

import {
  changeStatus,
  closeComplaint,
  fetchComplaint,
  reopenComplaint,
  updateStaffSummary,
} from "./workspace.api";

/**
 * Array-form keys, so `complaintKeys.all` invalidates every tab's read of this
 * complaint at once — see `usage-doc/admin/primitives.md`.
 */
export const complaintKeys = createQueryKeys("complaint");

/**
 * The complaint behind the workspace.
 *
 * Every tab calls this. React Query dedupes them onto one request and one cache
 * entry, which is what keeps the header's status chip and a tab's own reading
 * of the status from ever disagreeing.
 *
 * `retry: false` because the failure that matters here is a 404, and retrying a
 * 404 three times only delays the not-found state by a second.
 */
export function useComplaint(id: string) {
  return useQuery({
    queryKey: complaintKeys.detail(id),
    queryFn: () => fetchComplaint(id),
    retry: false,
  });
}

export function useUpdateStaffSummary(id: string) {
  return useAppMutation({
    mutationFn: ({ summary, reason }: { summary: string; reason: string }) =>
      updateStaffSummary(id, summary, reason),
    successMessage: "Summary updated. The change is on the record.",
    invalidateKeys: [complaintKeys.detail(id)],
  });
}

/**
 * A lifecycle move.
 *
 * One mutation for all three endpoints, because from the operator's side they
 * are one act with three destinations. The routing is here rather than at the
 * call site so no screen can invent a fourth path.
 */
export function useChangeStatus(id: string) {
  return useAppMutation({
    mutationFn: ({ to, reason }: { to: ComplaintStatus; reason: string }) => {
      if (to === "closed") return closeComplaint(id, reason);
      if (to === "reopened") return reopenComplaint(id, reason);
      return changeStatus(id, to, reason);
    },
    successMessage: "Status changed.",
    // The whole complaint tree, not just the detail: the history tab has a new
    // row. The registry lists go too — a status may now be changed from a table
    // row, and the row the operator just changed has to redraw where it stands.
    invalidateKeys: [complaintKeys.all, registryKeys.lists()],
  });
}
