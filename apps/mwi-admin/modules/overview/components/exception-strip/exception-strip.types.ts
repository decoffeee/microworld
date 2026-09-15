import type { ReactNode } from "react";

export interface ExceptionStripProps {
  title: string;
  /** Where the full list lives. */
  href: string;
  /** What the link says — named for what is there, not "See all". */
  linkLabel: string;
  isPending: boolean;
  isError: boolean;
  retry: () => void;
  /**
   * The sentence shown when there is nothing.
   *
   * Required, and deliberately per-strip: an empty moderation queue is **good
   * news** and an empty audit log is **suspicious**, and one shared "No items"
   * would flatten that difference into furniture.
   */
  emptyNote: string;
  /** One row per item. Empty means the empty state renders. */
  children: ReactNode[];
}
