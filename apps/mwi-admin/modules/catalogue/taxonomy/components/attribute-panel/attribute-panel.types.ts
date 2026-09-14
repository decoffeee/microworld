import type { Attribute, ProductType } from "../../taxonomy.types";

export interface AttributePanelProps {
  productType: ProductType;
}

export interface AttributeRowProps {
  attribute: Attribute;
  canDelete: boolean;
  onEdit: (attribute: Attribute) => void;
  onDelete: (attribute: Attribute) => void;
}
