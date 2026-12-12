import type { ReactNode } from "react";

export interface PanelProps {
  title: string;
  /** Quiet right-aligned context — usually the link to the real screen. */
  aside?: ReactNode;
  children: ReactNode;
}
