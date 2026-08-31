import type { RosterMember } from "../../general-view/GeneralViewDashboard.hooks";

export interface TasksToolbarProps {
  members: RosterMember[];
  taskCountByMember: Record<string, number>;
}
