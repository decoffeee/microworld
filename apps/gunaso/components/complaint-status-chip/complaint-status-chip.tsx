"use client";

import { StatusBadge } from "@peppermint/admin";

import type { ComplaintStatus } from "@/modules/core/registry";

import {
  COMPLAINT_TONES,
  type ComplaintStatusChipProps,
} from "./complaint-status-chip.types";

/**
 * A complaint's status, spelled the same way everywhere in the app.
 *
 * A thin binding of `StatusBadge` to `COMPLAINT_TONES`. It exists so no screen
 * can invent its own wording — the registry table, the workspace header, the
 * queues and the duplicate group all read one vocabulary, and "Awaiting update"
 * cannot become "Awaiting manual update" on one page out of nine.
 *
 * It is a **fact, never a control.** Where the operator may change the status,
 * that is a labelled action elsewhere on the page (DESIGN.md §1.9).
 */
export function ComplaintStatusChip({
  status,
  size = "xs",
}: ComplaintStatusChipProps) {
  return (
    <StatusBadge<ComplaintStatus>
      size={size}
      tones={COMPLAINT_TONES}
      value={status}
    />
  );
}
