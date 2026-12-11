export interface HomeBrowseFormFieldsProps {
  isLoading?: boolean;
  /** The section being edited — its own category stays pickable. `undefined` on create. */
  editingId?: string;
  /** The edited section's category, so the picker can show it before the taxonomy loads. */
  currentCategory?: { id: string; name: string };
}
