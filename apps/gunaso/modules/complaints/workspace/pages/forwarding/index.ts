export { WorkspaceForwarding } from "./forwarding";

// Re-exported for the sibling `/forwarding/[eventId]` routes (preview,
// confirm, delivery — built separately), which read the same event/body
// shapes and reuse the same step strip rather than each inventing their own.
export { StepStrip } from "./components";
export type { StepStripProps } from "./components";

export type {
  ForwardableAttachment,
  ForwardingBody,
  ForwardingDraftFormValues,
  ForwardingDraftPayload,
  ForwardingEvent,
  ForwardingEventStatus,
} from "./forwarding.types";

export {
  FORWARDING_EVENT_STATUS_LABEL,
  FORWARDING_STEPS,
} from "./forwarding.constants";
export type { ForwardingStepKey } from "./forwarding.constants";

export {
  forwardingKeys,
  useAwaitingInspectionCount,
  useCancelForwardingDraft,
  useForwardableAttachments,
  useForwardingBodies,
  useForwardingEvents,
  useMarkForwardingDraftReady,
  useSaveForwardingDraft,
} from "./forwarding.hooks";
