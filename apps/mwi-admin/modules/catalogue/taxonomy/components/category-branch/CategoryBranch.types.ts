import type { CategoryNode, ProductType } from "../../taxonomy.types";
import type { CategoryHandlers } from "../category-actions";

export interface CategoryBranchProps {
  /** The opened top-level category. */
  root: CategoryNode;
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  onClose: () => void;
}

export interface BranchCardProps {
  /** A second-level category. */
  node: CategoryNode;
  siblings: CategoryNode[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
}

export interface BranchRowProps {
  /** A third-level category — the depth ceiling. */
  node: CategoryNode;
  siblings: CategoryNode[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
}
