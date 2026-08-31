import type { TodaySnapshot } from "../../dashboard.types";

export interface TodayRailProps {
  /** Undefined while loading or after a failure. */
  snapshot?: TodaySnapshot;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
