import type { QueryPreview } from "../../watches.types";

export interface QueryPreviewPanelProps {
  /** The last result, or `null` when the test has not been run yet. */
  preview: QueryPreview | null;
  isPending: boolean;
  /** A sentence, or `null`. Present means the request failed. */
  error: string | null;
  onRetry: () => void;
}
