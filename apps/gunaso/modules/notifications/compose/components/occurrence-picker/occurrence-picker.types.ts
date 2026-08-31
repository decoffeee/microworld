import type { ComplaintOccurrence } from "../../notification-compose.types";

export interface OccurrencePickerProps {
  /** Already filtered to the selected purpose — see `ComposeForm`. */
  occurrences: ComplaintOccurrence[];
  value: string;
  onChange: (occurrenceId: string) => void;
  error?: string;
}
