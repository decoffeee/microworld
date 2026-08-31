export { ModuleNotificationCompose } from "./notification-compose";
export { ModuleNotificationDetail } from "./notification-detail";

/**
 * The notification vocabulary is exported because this sub-module is where it
 * was first written down — the queue module (`modules/queues/notifications`,
 * built independently by a sibling agent per the file-jail rule) describes the
 * same records from a list angle and should import these rather than
 * re-declaring them, once the two are wired together by the orchestrator.
 */
export type {
  ComplaintOccurrence,
  NotificationChannel,
  NotificationComplaintContext,
  NotificationComposeFormValues,
  NotificationDispatchAttempt,
  NotificationEvent,
  NotificationEventListParams,
  NotificationEventListResult,
  NotificationPurpose,
  NotificationRecipient,
  NotificationStatus,
  NotificationTemplate,
  RecipientKind,
  TemplateVariableKey,
} from "./notification-compose.types";

export {
  PURPOSE_LABELS,
  PURPOSE_OPTIONS,
  SMS_UNAVAILABLE_REASON,
  STATUS_TONES,
  isTerminalStatus,
} from "./notification-compose.constants";
