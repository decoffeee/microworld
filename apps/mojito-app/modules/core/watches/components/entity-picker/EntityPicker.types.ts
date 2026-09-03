import type { EntityRef } from "../../watches.types";

export interface EntityPickerProps {
  /**
   * Entities already on this watch. They seed the options so an id the operator
   * chose last month still shows its name before any search has run.
   */
  known?: EntityRef[];
}
