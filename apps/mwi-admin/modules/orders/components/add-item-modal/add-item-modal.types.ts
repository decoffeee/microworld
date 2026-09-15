import type { DraftItem } from "../../orders.types";

export interface AddItemModalProps {
  opened: boolean;
  onClose: () => void;
  onAdd: (item: DraftItem) => void;
  /** Variants already on the form, so the same one is not added twice. */
  takenVariants: string[];
}
