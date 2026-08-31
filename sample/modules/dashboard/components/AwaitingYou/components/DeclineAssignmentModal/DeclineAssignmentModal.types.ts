import type { WorkAssignment } from "@/lib/work";

export interface DeclineAssignmentModalProps {
  /** The assignment being declined, or `null` when the modal is closed. */
  assignment: WorkAssignment | null;
  onClose: () => void;
}

// Form-value type satisfies the FormWrapper Record<string, unknown> contract.
export interface DeclineAssignmentFormValues extends Record<string, unknown> {
  reason: string;
}
