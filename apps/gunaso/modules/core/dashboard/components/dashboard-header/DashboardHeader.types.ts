import type { DashboardRange, QueueDepths } from "../../dashboard.types";

export interface DashboardHeaderProps {
  range: DashboardRange;
  onRangeChange: (range: DashboardRange) => void;
  /** ISO timestamp the overall figures were computed at. */
  generatedAt?: string;
  /** True while either read is in flight — drives the refresh control's state. */
  refreshing?: boolean;
  onRefresh: () => void;
  /** Queue depths shown against the quick-actions menu items. */
  queues?: QueueDepths;
  /** True while the today read is in flight — the menu's counts show a dash. */
  queuesLoading?: boolean;
}
