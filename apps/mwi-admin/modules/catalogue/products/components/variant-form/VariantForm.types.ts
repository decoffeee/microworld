import type { VariantAdmin } from "../../products.types";

export interface VariantFormProps {
  productId: string;
  productTypeId: string;
  /** `undefined` for create, the row for edit. */
  variant?: VariantAdmin;
  /** The first variant is forced default — the switch disables itself. */
  isFirstVariant: boolean;
  onSaved: () => void;
}
