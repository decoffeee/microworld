import type { ReactNode } from "react";

import type { MetricIntent, MetricSummary, Tone } from "../../dashboard.types";

export interface StatTileProps {
  title: string;
  icon: ReactNode;
  className?: string;
  /** The number, its baseline comparison, and its sparkline series. */
  metric: MetricSummary;
  /** Whether a rise in this metric is good news. Decides the delta's colour. */
  intent: MetricIntent;
  /** Trails the number — "days", "%". Rendered quieter than the figure. */
  unit?: string;
  /**
   * Colours the figure itself. Reserved for a metric that *is* an exception
   * (SLA breaches); everything else leaves it at the body colour.
   */
  valueTone?: Tone;
  /** What the delta is measured against, e.g. "vs previous 30 days". */
  comparisonLabel?: string;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
