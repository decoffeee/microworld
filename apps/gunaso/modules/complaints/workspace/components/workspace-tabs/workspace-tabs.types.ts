export interface WorkspaceTabsProps {
  complaintId: string;
  /** Drives the count beside the Attachments tab. */
  attachmentCount: number;
  /** The current route, so the active tab is derived rather than held in state. */
  pathname: string;
}
