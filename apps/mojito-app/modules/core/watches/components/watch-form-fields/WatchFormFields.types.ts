import type { EntityRef } from "../../watches.types";

export interface WatchFormFieldsProps {
  /**
   * The entities already on this watch, so the picker can show their names
   * before any lookup has run. Empty on a new watch.
   */
  knownEntities?: EntityRef[];
}
