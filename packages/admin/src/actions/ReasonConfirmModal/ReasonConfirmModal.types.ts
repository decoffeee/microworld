import type { ReactNode } from "react";

/**
 * The default floor for a recorded reason.
 *
 * Ten characters is not arbitrary: it is short enough that a genuine reason
 * ("wrong ward", "duplicate of GN-…") passes on the first try, and long enough
 * that "ok", "n/a" and a single keystroke do not. The reason is written to an
 * append-only trail that nobody can edit afterwards, so the only chance to keep
 * it meaningful is here.
 */
export const DEFAULT_REASON_MIN_LENGTH = 10;

export interface ReasonConfirmOptions {
  /** Names the act, in the operator's words. e.g. `"Close this complaint"`. */
  title: string;
  /**
   * What will happen, stated plainly — including what cannot be undone.
   *
   * This is the whole point of the dialogue. A confirm that only asks "are you
   * sure?" transfers no information and trains the operator to click through it.
   */
  consequence: ReactNode;
  /** Label above the textarea. Defaults to `"Reason"`. */
  reasonLabel?: string;
  reasonPlaceholder?: string;
  /**
   * Who will read this, and where it is kept. Rendered under the field.
   * Defaults to a sentence naming the permanent record.
   */
  reasonDescription?: ReactNode;
  minLength?: number;
  /** Confirm button label. **Name the act**, never "Confirm" or "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** Red confirm button. Use for anything irreversible. */
  destructive?: boolean;
  /**
   * Runs on confirm. The modal stays open and the button shows a loader until
   * this settles; a rejection leaves the dialogue open with the typed reason
   * intact, so a failed request never costs the operator their words.
   */
  onConfirm: (reason: string) => void | Promise<unknown>;
  onCancel?: () => void;
}

export interface ReasonConfirmModalProps extends ReasonConfirmOptions {
  /** Closes the managed modal. Supplied by `openReasonConfirmModal`. */
  close: () => void;
}
