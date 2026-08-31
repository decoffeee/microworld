import type { StatusSlice } from "../../dashboard.types";

export interface StatusMixTileProps {
  className?: string;
  /** Every status and its count. Order is the API's; the tile does not re-sort. */
  statusMix: StatusSlice[];
  /** Every grievance ever recorded — the denominator the donut is a share of. */
  total: number;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
