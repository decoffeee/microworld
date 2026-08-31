import type { Attachment } from "../../attachments.types";

export interface FileRowProps {
  attachment: Attachment;
  onPreview: (attachment: Attachment) => void;
  onDownload: (attachment: Attachment) => void;
  onArchive: (attachment: Attachment) => void;
  isPreviewing: boolean;
  isDownloading: boolean;
  isArchiving: boolean;
}
