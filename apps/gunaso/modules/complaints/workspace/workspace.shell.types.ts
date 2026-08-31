import type { ReactNode } from "react";

export interface WorkspaceShellProps {
  complaintId: string;
  /** The active tab's panel. */
  children: ReactNode;
}

/** Props every tab panel receives from its `app/` route. */
export interface WorkspaceTabPanelProps {
  complaintId: string;
}
