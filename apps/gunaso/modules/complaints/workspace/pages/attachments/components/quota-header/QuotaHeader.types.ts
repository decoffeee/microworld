import type {
  AttachmentPolicy,
  AttachmentQuotaUsage,
} from "../../attachments.types";

export interface QuotaHeaderProps {
  usage: AttachmentQuotaUsage;
  policy: AttachmentPolicy;
}
