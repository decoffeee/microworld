import type { ReactNode } from "react";

export interface TypedConfirmOptions {
  title: string;
  /** What this does and what cannot be undone. */
  consequence: ReactNode;
  /**
   * The exact string the operator must type — normally the record's own public
   * identifier.
   *
   * Typing it is not a speed bump. It is the only defence against a *slip*: the
   * operator who meant this act but has the wrong record open. A checkbox or a
   * second "are you sure" catches neither (.claude/DESIGN.md §1.10).
   */
  phrase: string;
  /** Names what the phrase is. Defaults to `"identifier"`. */
  phraseLabel?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Additional reason textarea, with the same 10-character floor. */
  withReason?: boolean;
  reasonLabel?: string;
  reasonMinLength?: number;
  onConfirm: (input: { reason: string }) => void | Promise<unknown>;
  onCancel?: () => void;
}

export interface TypedConfirmModalProps extends TypedConfirmOptions {
  close: () => void;
}
