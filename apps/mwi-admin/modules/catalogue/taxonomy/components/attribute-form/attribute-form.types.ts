import type { Attribute, AttributeFormValues } from "../../taxonomy.types";

export interface AttributeFormProps {
  attribute?: Attribute;
  /** The type this attribute belongs to. Not editable — it is the panel's context. */
  productTypeId: string;
  /** True while the attribute has values — `value_type` is then locked. */
  typeLocked: boolean;
  /**
   * True while any value has `usage_count > 0` — `product_type` and
   * `is_variant_axis` are then fixed (`INVENTORY_ATTRIBUTE_IN_USE`).
   */
  inUse: boolean;
  isLoading: boolean;
  onSubmit: (values: AttributeFormValues) => void;
}

export interface AttributeFieldsProps {
  isLoading: boolean;
  typeLocked: boolean;
  inUse: boolean;
}
