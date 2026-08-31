import type { ReactNode } from "react";

import type { ComplaintRecord } from "../../../../workspace.types";

export interface FactGridProps {
  complaint: ComplaintRecord;
}

/**
 * One tile. `color` is set only where the value changes what happens next, and
 * it tints the **value text only** — never the card and never the label.
 */
export interface FactTileProps {
  icon: ReactNode;
  label: string;
  value: string;
  color?: string;
}
