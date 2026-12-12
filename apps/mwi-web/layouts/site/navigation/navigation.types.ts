import type { NavCategory } from "@/config/navigation";

export interface MobileMenuProps {
  opened: boolean;
  onClose: () => void;
  /** The same department menus the desktop bar shows. */
  categories: NavCategory[];
  /** The store's phone line, already joined for display. */
  phones: string;
}
