import type { PublicResponse } from "../../communications.types";

export interface ResponseListProps {
  responses: PublicResponse[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onCompose: () => void;
  onCorrect: (response: PublicResponse) => void;
  onReady: (responseId: string) => void;
  onPublish: (responseId: string) => void;
  onReturnToDraft: (responseId: string) => void;
  onArchive: (responseId: string) => void;
  /** Any response mutation in flight — disables the row it targets. */
  pendingResponseId: string | null;
}
