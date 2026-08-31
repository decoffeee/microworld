import type { FileAvailabilityState } from "@/lib/documents";

export interface ScanStateBadgeProps {
  availability: FileAvailabilityState;
  compact?: boolean;
}
