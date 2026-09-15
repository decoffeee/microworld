import type { ReactNode } from "react";

export interface SectionHeadingProps {
  title: string;
  /** Quiet right-aligned context — a unit, the window, a legend. */
  aside?: ReactNode;
  /** `h2` under the page's hero; `h3` for a region inside a region. */
  level?: "h2" | "h3";
}
