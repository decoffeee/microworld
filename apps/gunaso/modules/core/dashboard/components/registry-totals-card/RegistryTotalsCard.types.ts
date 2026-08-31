import type { RegistryTotals } from "../../dashboard.types";

export interface RegistryTotalsCardProps {
  totals?: RegistryTotals;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
