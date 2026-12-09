export interface CollectionFailureProps {
  /** `getApiErrorMessage` of the failed request. */
  message: string;
  onRetry: () => void;
}
