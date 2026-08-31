import type { AttachmentRecord } from "../../attachment-detail.types";

export interface ActionsPanelProps {
  attachment: AttachmentRecord;
  complaintId: string;
  /** Gates the Archive action by absence — an administrator-only act. */
  isAdministrator: boolean;
}
