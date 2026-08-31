import type { DuplicateGroupSummary } from "../../duplicates.types";

export interface GroupStatusCardProps {
  /** `undefined` while the read is still in flight. `null` is a real, resolved "no group" answer. */
  group: DuplicateGroupSummary | null | undefined;
  isLoading: boolean;
  isError: boolean;
}
