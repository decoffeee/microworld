import type { QueueDepths } from "../../dashboard.types";

export interface WaitingCardProps {
  /** Undefined while loading or after a failure. */
  queues?: QueueDepths;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
