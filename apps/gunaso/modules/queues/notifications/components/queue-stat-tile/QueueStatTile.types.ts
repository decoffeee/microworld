import type { ReactNode } from "react";

export interface QueueStatTileProps {
  /**
   * The glyph beside the label, in the heading row. `aria-hidden` is the
   * caller's job — the label is what a screen reader reads.
   */
  icon: ReactNode;
  /** What the figure counts, e.g. `"Queued"`. Sits in the heading, not below. */
  label: string;
  /** The pre-formatted figure, e.g. `"4"`, `"12 min"`, `"—"`. */
  value: string;
  loading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
}
