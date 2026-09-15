export interface RecordMovementModalProps {
  opened: boolean;
  variantId: string;
  /** "Product name — suffix or SKU", shown in the modal title. */
  variantLabel: string;
  onClose: () => void;
  /** Fires once the movement is recorded, before the modal closes. */
  onRecorded: () => void;
}
