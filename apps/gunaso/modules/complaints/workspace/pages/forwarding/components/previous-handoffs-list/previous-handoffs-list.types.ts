import type { ForwardingEvent } from "../../forwarding.types";

export interface PreviousHandoffsListProps {
  events: ForwardingEvent[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}
