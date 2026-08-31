import type { FeedbackRecord } from "../../communications-new.types";

export interface FeedbackFormProps {
  complaintId: string;
  /**
   * `undefined` — still loading (see the module doc's Loading state).
   * `null` — nothing recorded yet; render the capture form.
   * A record — already recorded; render the read-only view.
   */
  existingFeedback: FeedbackRecord | null | undefined;
  isLoadingExisting: boolean;
  isExistingFeedbackError: boolean;
  onRecorded: () => void;
}

export interface FeedbackReadOnlyViewProps {
  feedback: FeedbackRecord;
}
