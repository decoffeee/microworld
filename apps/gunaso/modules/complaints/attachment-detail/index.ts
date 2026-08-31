export { ModuleAttachmentDetail } from "./attachment-detail";

export { ActionsPanel, SafetyPanel, ViewerPanel } from "./components";
export type {
  ActionsPanelProps,
  SafetyPanelProps,
  ViewerPanelProps,
} from "./components";

export {
  attachmentKeys,
  useAccessEvents,
  useArchiveAttachment,
  useAttachment,
  useAttachmentIntegrity,
  useAttachmentUsage,
  useMintDownloadToken,
  useOpenPreviewToken,
  usePreviewToken,
} from "./attachment-detail.hooks";

export {
  ACCESS_EVENT_LABELS,
  CERTIFIED_CLEAN_LABEL,
  PREVIEW_TOKEN_TTL_SECONDS,
} from "./attachment-detail.constants";

export {
  formatByteSize,
  formatChecksum,
  isHeld,
  parseByteSize,
  toTrailEntries,
} from "./attachment-detail.utils";

export type {
  AccessEvent,
  AccessEventKind,
  AccessToken,
  AccessTokenPurpose,
  AttachmentIntegrity,
  AttachmentRecord,
  AttachmentUsageEntry,
  ScanVerdict,
  UsageReference,
} from "./attachment-detail.types";
