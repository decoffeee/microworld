import type { ReactNode } from "react";

import type { TileCount } from "../../overview.types";

export interface CountTileProps {
  label: string;
  count: TileCount;
  /** One line under the figure — a caveat, or what the figure is of. */
  note?: ReactNode;
  /** Where the figure's rows live. Omitted when there is nowhere to go. */
  href?: string;
}
