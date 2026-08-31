import type { PersonView, WorkActionKind } from "../../caseView";

export interface ProfileToolbarProps {
  /** Case reference number — absent while the case is still loading. */
  reference?: string;
  /** Returns to the cases list. */
  onBack: () => void;
  /** Commands offered for the case's current status. */
  actions?: WorkActionKind[];
  onAction?: (action: WorkActionKind) => void;
  /** A command is in flight (disables the controls). */
  actionPending?: boolean;
  /** Current accountable owner — shown on the assign control. */
  owner?: PersonView | null;
  /** Current deadline, formatted — shown on the deadline control. */
  dueLabel?: string;
}
