import type {
  AttachmentIntegrity,
  AttachmentRecord,
} from "../../attachment-detail.types";

export interface SafetyPanelProps {
  attachment: AttachmentRecord;
  /** `undefined` while `/integrity/` is still loading. */
  integrity: AttachmentIntegrity | undefined;
  integrityFailed: boolean;
}
