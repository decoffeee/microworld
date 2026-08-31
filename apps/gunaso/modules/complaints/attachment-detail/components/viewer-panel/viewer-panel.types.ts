import type {
  AttachmentIntegrity,
  AttachmentRecord,
} from "../../attachment-detail.types";

export interface ViewerPanelProps {
  attachment: AttachmentRecord;
  /** `undefined` while `/integrity/` is still loading — the viewer degrades gracefully. */
  integrity: AttachmentIntegrity | undefined;
  /**
   * Whether the signed-in operator is `isSuperuser`. Gates the "Open in
   * console →" link by **absence**, not `disabled` — see the module doc.
   */
  isAdministrator: boolean;
}
