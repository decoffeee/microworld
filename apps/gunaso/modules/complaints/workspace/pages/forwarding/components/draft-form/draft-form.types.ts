import type { ReactNode } from "react";

import type {
  ForwardingBody,
  ForwardingDraftPayload,
} from "../../forwarding.types";

export interface DraftFormProps {
  bodies: ForwardingBody[];
  isBodiesLoading: boolean;
  isBodiesError: boolean;
  onRetryBodies: () => void;
  /** Whether a draft already exists to cancel. `false` disables that button. */
  canCancel: boolean;
  isSaving: boolean;
  isMarkingReady: boolean;
  isCancelling: boolean;
  /** Called only after the form has passed validation. */
  onMarkReady: (payload: ForwardingDraftPayload) => void;
  onSaveAndComeBack: (payload: ForwardingDraftPayload) => void;
  onCancel: () => void;
  /**
   * Rendered between the message field and the three buttons.
   *
   * The evidence picker and the identity notice go here rather than beside the
   * form or above it: both are things you check *after* writing the message and
   * *before* committing it, and "Mark ready" is the commit. A panel off to one
   * side is one the eye has already left by then.
   */
  beforeActions?: ReactNode;
}
