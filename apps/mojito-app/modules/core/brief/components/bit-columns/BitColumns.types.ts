import type { DayVolume } from "../../brief.types";

export interface BitColumnsProps {
  /** One entry per day, oldest first. */
  days: DayVolume[];
}
