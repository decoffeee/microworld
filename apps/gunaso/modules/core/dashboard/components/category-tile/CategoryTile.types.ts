import type { CategoryCount } from "../../dashboard.types";

export interface CategoryTileProps {
  className?: string;
  /** Highest count first. The tile renders the order it is given. */
  categories: CategoryCount[];
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
