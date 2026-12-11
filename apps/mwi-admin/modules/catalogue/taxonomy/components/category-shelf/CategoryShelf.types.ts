import type {
  CategoryNode,
  Department,
  ProductType,
} from "../../taxonomy.types";
import type { CategoryHandlers } from "../category-actions";

export interface CategoryShelfProps {
  /** `null` for the shelf of categories whose department is missing. */
  department: Department | null;
  /** Top-level categories in this department, in on-screen order. */
  roots: CategoryNode[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  /** The top-level category whose branch is open, anywhere on the tab. */
  openId: string | null;
  onToggleOpen: (node: CategoryNode) => void;
  /** Opens the create modal for a top-level category in this department. */
  onAddRoot: (departmentId: string) => void;
}

export interface ShelfHeaderProps {
  department: Department | null;
  count: number;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onAddRoot: (departmentId: string) => void;
}
