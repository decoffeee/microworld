import type {
  ComplaintOccurrence,
  NotificationComplaintContext,
  NotificationTemplate,
} from "../../notification-compose.types";

export interface ComposeSectionsProps {
  complaintContext: NotificationComplaintContext;
  templates: NotificationTemplate[];
  occurrences: ComplaintOccurrence[];
  onBack: () => void;
}
