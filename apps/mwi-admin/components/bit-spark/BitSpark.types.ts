export interface BitSparkProps {
  /** The series, oldest first. */
  values: number[];
  width: number;
  height: number;
  /** `red` for a net-negative story, `ink` for everything else. */
  tone?: "ink" | "red";
  /**
   * Accessible name. Omit when the numbers the trail draws are already in
   * text beside it — then it is decorative and hidden from the tree.
   */
  label?: string;
}
