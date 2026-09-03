export interface WatchFailureProps {
  /** The API's own sentence. */
  message: string;
  onRetry: () => void;
}
