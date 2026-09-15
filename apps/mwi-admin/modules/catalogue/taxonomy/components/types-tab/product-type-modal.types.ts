import type { ProductType, ProductTypeFormValues } from "../../taxonomy.types";

export interface ProductTypeModalProps {
  opened: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Absent for a create. */
  productType?: ProductType;
  onCreate: (values: ProductTypeFormValues) => Promise<ProductType>;
  onUpdate: (id: string, values: ProductTypeFormValues) => Promise<ProductType>;
}
