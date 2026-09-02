import type { Calibration } from "../../brief.types";

export interface CalibrationProps {
  /** `null` while no forecast has resolved. */
  calibration: Calibration | null;
}
