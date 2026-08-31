import type { Feedback } from "../../communications.types";

export interface FeedbackCardProps {
  complaintId: string;
  feedback: Feedback | null | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}
