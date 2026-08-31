export interface RateTileProps {
  className?: string;
  /** 0–100. The share of grievances in the window that reached a resolution. */
  ratePct: number;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
