import type { DuplicateCandidate } from "../../candidates.types";

export interface ComparisonModalProps {
  candidate: DuplicateCandidate;
  opened: boolean;
  onClose: () => void;
  /** Opens the link confirm. The modal never links directly — the confirm still runs. */
  onAccept: () => void;
  /** Opens the reason-confirm. Same rule: this only asks the question. */
  onReject: () => void;
  acceptPending: boolean;
  rejectPending: boolean;
}
