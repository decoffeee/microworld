/**
 * A density step on the ink ramp. Identity here is emphasis, never hue
 * (`design-system.md` §1.2): the part that matters most is `ink`, the part
 * that is settled or absent is `faint`.
 */
export type CellTone = "ink" | "mid" | "faint";

export interface CellPart {
  /** A count, not a percentage — the bar works the shares out. */
  value: number;
  tone: CellTone;
}

export interface CellBarProps {
  /** The parts of the whole, in the order they are drawn, left to right. */
  parts: CellPart[];
  /** How many cells the whole is drawn as. */
  cells: number;
  /** Cell size in px (in viewBox units when `fluid`). */
  cell?: number;
  /** Stretch to the container's width, keeping the cells square. */
  fluid?: boolean;
  /**
   * Accessible name — what the bar shows, in a sentence. Omit when the counts
   * it draws are already in text beside it; then it is decorative.
   */
  label?: string;
}

export interface CellSwatchProps {
  tone: CellTone;
}
