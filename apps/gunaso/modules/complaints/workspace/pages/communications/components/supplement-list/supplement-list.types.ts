import type { Supplement } from "../../communications.types";

export interface SupplementListProps {
  complaintId: string;
  supplements: Supplement[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}
