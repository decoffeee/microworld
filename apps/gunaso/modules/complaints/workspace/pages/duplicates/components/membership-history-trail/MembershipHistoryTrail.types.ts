import type { MembershipEvent } from "../../duplicates.types";

export interface MembershipHistoryTrailProps {
  events: MembershipEvent[] | undefined;
  isLoading: boolean;
  isError: boolean;
}
