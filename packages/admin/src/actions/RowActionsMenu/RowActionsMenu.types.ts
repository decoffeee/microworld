import type { ElementType, ReactNode } from "react";

/**
 * One entry in a row's action menu.
 *
 * **A control the operator cannot use is not rendered.** `hidden` removes the
 * item outright; `disabled` is for something they could do *later*, and it
 * requires `disabledReason` so the row can say why rather than presenting a dead
 * lever (.claude/DESIGN.md — "absent, not disabled").
 */
export interface RowAction<T> {
  key: string;
  /** Menu label, or a function of the row when the wording depends on state. */
  label: string | ((record: T) => string);
  icon?: ReactNode;
  onClick?: (record: T) => void;
  /** Navigation target. Rendered through `linkComponent`; exclusive with `onClick`. */
  href?: string | ((record: T) => string);
  /**
   * Remove the item entirely for this row — permission, or a lifecycle state
   * in which the act is meaningless. Prefer this over `disabled`.
   */
  hidden?: (record: T) => boolean;
  /** Present but not yet available. Must be paired with `disabledReason`. */
  disabled?: (record: T) => boolean;
  disabledReason?: string;
  /**
   * Red treatment and a position below a divider, at the far end of the menu —
   * Fitts's law in reverse, so the irreversible item is the hardest to hit by
   * accident (.claude/DESIGN.md §1.5).
   */
  destructive?: boolean;
}

export interface RowActionsMenuProps<T> {
  record: T;
  actions: RowAction<T>[];
  /** Accessible name for the trigger. Defaults to `"Row actions"`. */
  ariaLabel?: string;
  /**
   * Render a labelled button instead of the dots icon, using this as its text.
   *
   * For the menu outside a table — a card or a detail panel, where the dots sit
   * in open space with no column of siblings to teach what they are. In a table
   * leave this unset: a word repeated down every row is noise, and the column
   * itself is the affordance.
   */
  triggerLabel?: string;
  /** Router link used for `href` actions. Defaults to `"a"` — pass `next/link`. */
  linkComponent?: ElementType;
}
