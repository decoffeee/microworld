import type { RosterMember } from "../../GeneralViewDashboard.hooks";

export interface TeamMembersPanelProps {
  members: RosterMember[];
  taskCountByMember: Record<string, number>;
  selectedMemberId: string | null;
  onSelect: (id: string | null) => void;
}
