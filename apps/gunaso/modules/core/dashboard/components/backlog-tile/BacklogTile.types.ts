import type { BacklogBucket } from "../../dashboard.types";

export interface BacklogTileProps {
  className?: string;
  /** Youngest bucket first. The tile renders the order it is given. */
  buckets: BacklogBucket[];
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
