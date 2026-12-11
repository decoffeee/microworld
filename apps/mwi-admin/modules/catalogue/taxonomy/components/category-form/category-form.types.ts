import type {
  Category,
  CategoryFormValues,
  CategoryNode,
  Department,
  ProductType,
} from "../../taxonomy.types";

export interface CategoryFormProps {
  /** The row being edited, or `undefined` for a create. */
  category?: Category;
  /** Pre-selected parent on a create — the node the operator pressed "add inside" on. */
  defaultParent?: CategoryNode | null;
  /** Pre-selected department on a root create — the shelf the operator pressed "add" on. */
  defaultDepartment?: string | null;
  departments: Department[];
  productTypes: ProductType[];
  /** Every node, for the parent picker and its depth guard. */
  tree: CategoryNode[];
  /** True while the category has products — `product_type` is then locked. */
  typeLocked: boolean;
  isLoading: boolean;
  onSubmit: (values: CategoryFormValues) => void;
}

export interface CategoryFieldsProps {
  category?: Category;
  departments: Department[];
  editingId?: string;
  isLoading: boolean;
  productTypes: ProductType[];
  tree: CategoryNode[];
  typeLocked: boolean;
}

export interface CategoryImageProps {
  category: Category;
  disabled?: boolean;
}
