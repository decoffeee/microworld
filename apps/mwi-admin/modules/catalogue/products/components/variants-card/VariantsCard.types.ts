export interface VariantGridProps {
  /**
   * Replaces the "add a blank row" button with "Add new variants", which
   * calls this instead — a type with options adds rows through the generator.
   */
  onAddRequest?: () => void;
  /** Hides the add button while the add panel is already open. */
  hideAdd?: boolean;
}

export interface VariantGeneratorProps {
  /** Called when the panel is done: after generating, adding a row, or Cancel. */
  onClose: () => void;
}
