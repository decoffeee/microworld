import type { WorkAttachment } from "@/lib/work";

export interface FilesPanelProps {
  attachments: WorkAttachment[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}
