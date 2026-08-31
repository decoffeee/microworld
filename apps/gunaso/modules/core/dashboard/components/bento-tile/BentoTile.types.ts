import type { ReactNode } from "react";

import type { Tone } from "../../dashboard.types";

export interface BentoTileProps {
  /** What the tile measures, in the operator's words. */
  title: string;
  /** Phosphor glyph naming the concept. One icon per concept across the page. */
  icon: ReactNode;
  /** Grid placement class, supplied by the parent's CSS module. */
  className?: string;
  /** Quiet right-aligned context — a unit, a total, the window. */
  hint?: ReactNode;
  /** Colours the glyph only. `neutral` leaves it grey on purpose. */
  tone?: Tone;
  /** Renders a skeleton in place of the body. */
  loading?: boolean;
  /** Renders a recoverable failure in place of the body. */
  error?: Error | null;
  /** Wired to the tile's retry affordance. Required for `error` to be actionable. */
  onRetry?: () => void;
  /** True when the request succeeded but there is nothing to plot. */
  empty?: boolean;
  /** Orients the operator instead of shrugging. Shown when `empty`. */
  emptyLabel?: string;
  children: ReactNode;
}
