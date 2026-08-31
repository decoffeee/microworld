import type { GroupEvent, GroupMembership } from "../../group-detail.types";

export interface MembershipSectionsProps {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  linkedMembers: GroupMembership[];
  events: GroupEvent[];
  isUnlinking: boolean;
  onUnlink: (membership: GroupMembership) => void;
}
