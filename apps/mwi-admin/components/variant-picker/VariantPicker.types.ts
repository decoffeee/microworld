/** One search hit — the subset of `VariantAdmin` a picker needs (`inventory.md`). */
export interface VariantOption {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  name_suffix: string;
  /** Decimal string — the regular price a deal must stay below. */
  price: string;
  is_default: boolean;
  is_active: boolean;
}

export interface VariantPickerProps {
  value: string | null;
  onChange: (id: string | null, option: VariantOption | null) => void;
  label?: string;
  description?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Variant ids already chosen (a campaign's items) — hidden from hits. */
  excludeIds?: string[];
  /**
   * The saved value's label on an edit form — without it a set `value` shows
   * as an empty field until the operator searches.
   */
  initialLabel?: string;
}
