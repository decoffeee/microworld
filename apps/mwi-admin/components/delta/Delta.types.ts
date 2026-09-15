export interface DeltaProps {
  /** Signed movement. The sign picks the glyph; the magnitude is printed. */
  value: number;
  /** Trails the number — "%", " pts". */
  unit?: string;
  /** True when this movement is bad news; the only thing that turns it red. */
  bad?: boolean;
}
