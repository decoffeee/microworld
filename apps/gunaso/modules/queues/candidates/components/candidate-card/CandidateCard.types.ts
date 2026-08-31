import type { DuplicateCandidate } from "../../candidates.types";

export interface CandidateCardProps {
  candidate: DuplicateCandidate;
  /** Fires after the operator confirms the link dialogue. */
  onAccept: (id: string) => void;
  /**
   * Fires after the reason-confirm modal collects a valid reason. Returns a
   * promise so a failed rejection keeps the dialogue open with the reason
   * intact (`openReasonConfirmModal`'s own contract).
   */
  onReject: (id: string, reason: string) => Promise<unknown>;
  /** Whether *this* card's accept is in flight — not any other card's. */
  acceptPending: boolean;
  /** Whether *this* card's reject is in flight. */
  rejectPending: boolean;
}
