export interface BlogEditFailureProps {
  /** The server's sentence, from `getApiErrorMessage`. */
  message?: string;
  onRetry: () => void;
}
