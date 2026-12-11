import type { CategoryNode, ProductType } from "../../taxonomy.types";

export interface CategoryKindProps {
  node: CategoryNode;
  productTypes: ProductType[];
  size?: "xs" | "sm";
}
