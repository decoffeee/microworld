"use client";

import { createQueryKeys } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import {
  fetchAttachmentAudit,
  fetchClassificationRevisions,
  fetchCommunicationsTimeline,
  fetchDuplicateEvents,
  fetchFieldRevisions,
  fetchForwardingLog,
  fetchStatusHistory,
  fetchTimeline,
} from "./history.api";
import type { HistoryFeeds } from "./history.types";

/**
 * One key per complaint, not per feed — the eight requests below always
 * travel together, so there is never a reason to invalidate or refetch one
 * without the rest.
 */
export const historyKeys = createQueryKeys("history");

/**
 * All eight feeds for one complaint, fetched in parallel and assembled into
 * `HistoryFeeds`.
 *
 * The merge into a single rendered list is deliberately **not** done here —
 * that belongs to `selectHistoryFeed`/`toTrailEntries` in `history.utils.ts`,
 * which is called per-render with the currently selected filter. Doing it
 * here would mean recomputing (or caching) seven different merged shapes
 * instead of one raw fetch; keeping this hook's job to "get the eight arrays"
 * and the utils' job to "arrange them" is also what makes the ordering
 * contract testable on its own, without a network mock.
 */
export function useHistoryFeeds(complaintId: string) {
  return useQuery({
    queryKey: historyKeys.detail(complaintId),
    queryFn: async (): Promise<HistoryFeeds> => {
      const [
        timeline,
        statusHistory,
        fieldRevisions,
        classificationRevisions,
        duplicateEvents,
        communicationsTimeline,
        forwardingLog,
        attachmentAudit,
      ] = await Promise.all([
        fetchTimeline(complaintId),
        fetchStatusHistory(complaintId),
        fetchFieldRevisions(complaintId),
        fetchClassificationRevisions(complaintId),
        fetchDuplicateEvents(complaintId),
        fetchCommunicationsTimeline(complaintId),
        fetchForwardingLog(complaintId),
        fetchAttachmentAudit(complaintId),
      ]);

      return {
        timeline,
        statusHistory,
        fieldRevisions,
        classificationRevisions,
        duplicateEvents,
        communicationsTimeline,
        forwardingLog,
        attachmentAudit,
      };
    },
  });
}
