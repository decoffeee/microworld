import type { ForwardableAttachment } from "../../forwarding.types";

export interface EvidencePanelProps {
  attachments: ForwardableAttachment[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** How many files on this complaint are still awaiting inspection. */
  awaitingCount: number;
  /** Whether the checkboxes may be interacted with at all. */
  disabled?: boolean;
}

export interface EvidenceCardProps {
  attachment: ForwardableAttachment;
  selected: boolean;
  disabled?: boolean;
  onToggle: () => void;
}
