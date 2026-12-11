import type { Attribute, AttributeValue } from "../../taxonomy.types";

export interface AttributeValueListProps {
  attribute: Attribute;
}

export interface SwatchEditorProps {
  attribute: Attribute;
  value: AttributeValue;
}
