import type { ReactNode } from "react";

export interface ModuleHeaderProps {
  /** The page's primary entity, in the operator's vocabulary — "Users", not "user_accounts". */
  title: ReactNode;
  /**
   * Total records behind the title. Rendered as a quiet fact beside it, never
   * as a badge: a badge is the shape this design system reserves for *status*,
   * and a count is not a status (see .claude/DESIGN.md 1.9).
   */
  count?: number;
  /**
   * Screen-reader phrasing for `count`. Defaults to "<count> records" — pass
   * the entity noun when the header sits on a page where "records" is vague.
   */
  countLabel?: string;
  /** The operational question the page answers, or any one-line orientation. */
  description?: ReactNode;
  /** Centred slot — tabs, a segmented control, a step indicator. */
  center?: ReactNode;
  /** Right-aligned action slot. The page's primary action belongs here. */
  right?: ReactNode;
  /** Draws a rule beneath the header, separating it from the work area. */
  withDivider?: boolean;
  /**
   * Pins the header to the top of its scroll container. Use on long list and
   * detail pages so the entity and its primary action stay reachable while the
   * operator scrolls (DESIGN.md 1.3 — the interface is the memory).
   */
  sticky?: boolean;
}
