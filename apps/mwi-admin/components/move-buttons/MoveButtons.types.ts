export interface MoveButtonsProps {
  /** The row's name, for the buttons' accessible labels. */
  itemLabel: string;
  onUp: () => void;
  onDown: () => void;
  /** First row, or reordering is unavailable (a search or a tab is narrowing the list). */
  disableUp?: boolean;
  /** Last row, or reordering is unavailable. */
  disableDown?: boolean;
  /** A move is in flight anywhere in the list — every button waits. */
  pending?: boolean;
}
