import type { Attribute, AttributeFormValues } from "../../taxonomy.types";

export interface AttributeFormProps {
  attribute?: Attribute;
  /** The type this attribute belongs to. Not editable — it is the panel's context. */
  productTypeId: string;
  /** True while the attribute has values — `value_type` is then locked. */
  typeLocked: boolean;
  isLoading: boolean;
  onSubmit: (values: AttributeFormValues) => void;
}
