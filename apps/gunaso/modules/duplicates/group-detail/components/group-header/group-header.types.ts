import type { GroupStatus } from "../../group-detail.types";

export interface GroupHeaderProps {
  title: string;
  code: string;
  status: GroupStatus;
  linkedCount: number;
}
