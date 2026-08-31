import type { DashboardRange, TrendPoint } from "../../dashboard.types";

export interface VolumeTileProps {
  className?: string;
  /** Received vs resolved per bucket, oldest first. */
  trend: TrendPoint[];
  /** The window the trend covers — rendered as the tile's context. */
  range: DashboardRange;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
