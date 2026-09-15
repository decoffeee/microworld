import type { ReviewModeration } from "../../reviews.types";

export interface VerdictModalProps {
  opened: boolean;
  /** The full row — the modal renders the evidence from it, no follow-up GET. */
  review: ReviewModeration;
  onClose: () => void;
  /** Fires once a verdict is recorded, before the modal closes. */
  onModerated: () => void;
}
