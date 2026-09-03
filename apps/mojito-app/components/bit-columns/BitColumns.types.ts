import type { DayVolume } from "@/modules/core/_shared/media.types";

export interface BitColumnsProps {
  /** One entry per day, oldest first. */
  days: DayVolume[];
}
