import type { ReactNode } from "react";

export interface BlockedDialogInput {
  title: string;
  message: ReactNode;
  /** A second sentence, dimmed — for "nothing has changed" style reassurance. */
  note?: string;
  /** The one real alternative, when there is one — e.g. "Deactivate instead". */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}
