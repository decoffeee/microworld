import type { WorkItem } from "@/lib/work";

export interface CreateTaskModalProps {
  opened: boolean;
  onClose: () => void;
  /** The actor's active cases — the required case picker reads from this. */
  cases: WorkItem[];
}

// FormWrapper requires the value type to satisfy Record<string, unknown> — the
// framework's form-state contract, not a domain entity. `caseId` is the parent
// work item the task is created under. Dates are Mantine 9 "YYYY-MM-DD" strings.
export interface CreateTaskFormValues extends Record<string, unknown> {
  caseId: string;
  title_np: string;
  title_en: string;
  description: string;
  due_at: string | null;
  review_required: boolean;
  is_mandatory: boolean;
}
