import type {
  CategoryNode,
  Department,
  ProductType,
} from "../../taxonomy.types";
import type { CategoryHandlers } from "../category-actions";

/** One department and the top-level categories filed under it. */
export interface DepartmentGroup {
  /** `null` for the group of categories whose department is missing. */
  department: Department | null;
  /** Top-level categories in this department, in on-screen order. */
  roots: CategoryNode[];
}

/** Which rows are open, and how to flip one. Keyed by `groupKey` or node id. */
export interface TreeExpansion {
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
}

export interface CategoryTreeProps {
  /** Every department, in order, including the empty ones. */
  groups: DepartmentGroup[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  /** Opens the create modal for a top-level category in this department. */
  onAddRoot: (departmentId: string) => void;
}

export interface DepartmentItemProps {
  group: DepartmentGroup;
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  expansion: TreeExpansion;
  onAddRoot: (departmentId: string) => void;
}

export interface CategoryItemProps {
  node: CategoryNode;
  /** The node's siblings in on-screen order, for the move items. */
  siblings: CategoryNode[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  expansion: TreeExpansion;
}

export interface TreeToggleProps {
  /** `null` when the row has nothing inside it, so there is nothing to open. */
  open: boolean | null;
  onToggle: () => void;
  children: React.ReactNode;
}
