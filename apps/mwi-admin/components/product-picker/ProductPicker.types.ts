/** One search hit — the subset of `ProductAdminRow` a picker needs. */
export interface ProductOption {
  id: string;
  name: string;
  status: "draft" | "published" | "archived";
  brand_name: string;
  price_min: string | null;
  price_max: string | null;
}

export interface ProductPickerProps {
  value: string | null;
  onChange: (id: string | null, option: ProductOption | null) => void;
  label?: string;
  description?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Ids already chosen elsewhere (a collection's items) — hidden from hits. */
  excludeIds?: string[];
  /** The current selection's name, so an edit form shows it before any search. */
  initialLabel?: string;
}
