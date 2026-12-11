import type { HomeSectionPublic } from "@/modules/content";

export interface CategoryTabProps {
  section: HomeSectionPublic;
  selected: boolean;
  onSelect: (id: string) => void;
}
