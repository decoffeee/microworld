import type { TaskWithWork } from "@/lib/work";

export type TaskCommandKind = "return" | "block" | "unblock";

export interface TaskCommandModalProps {
  command: TaskCommandKind | null;
  /** The task the command runs against — its `.work` FK scopes the mutation. */
  task: TaskWithWork | null;
  onClose: () => void;
}

// Form-value types satisfy the FormWrapper Record<string, unknown> contract.
export interface ReturnValues extends Record<string, unknown> {
  reason: string;
  report: string;
  evidence: string;
}
export interface BlockValues extends Record<string, unknown> {
  blocker_type: string;
  description: string;
}
export interface UnblockValues extends Record<string, unknown> {
  resolution_note: string;
}
