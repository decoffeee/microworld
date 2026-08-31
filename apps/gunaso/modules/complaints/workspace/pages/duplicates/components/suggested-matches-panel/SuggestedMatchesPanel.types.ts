import type { SuggestedMatch } from "../../duplicates.types";

export interface SuggestedMatchesPanelProps {
  results: SuggestedMatch[] | undefined;
  isFetching: boolean;
  isError: boolean;
  /** Whether "find suggested matches" has been pressed at least once this session. */
  hasRequested: boolean;
  onRequest: () => void;
  onQueue: (match: SuggestedMatch) => void;
  /** The `complaintId` currently being queued, or `null`. */
  pendingComplaintId: string | null;
}
