import type { FileRef, Priority } from "../../../../module.api";

/** A candidate task the picker can add to today's focus. */
export interface FocusPickerOption {
  id: string;
  title: string;
  file: FileRef;
  priority: Priority;
  due: string;
  overdue?: boolean;
}

export interface FocusPickerProps {
  opened: boolean;
  onClose: () => void;
  /** Eligible tasks (todo/in_progress column), soonest due date first. */
  options: FocusPickerOption[];
  selectedIds: string[];
  maxSelected: number;
  onToggle: (id: string) => void;
}
