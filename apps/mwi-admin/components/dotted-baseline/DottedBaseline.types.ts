export interface DottedBaselineProps {
  /** Length of the run in px. */
  width: number;
  /** Where the run starts. */
  y: number;
  x?: number;
  /** Run the dots downward from (x, y) instead of rightward. */
  vertical?: boolean;
}
