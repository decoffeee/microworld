export interface BoardFailureProps {
  /** The API's message, when it has one. Shown under the fixed sentence. */
  message?: string;
  onRetry: () => void;
}
