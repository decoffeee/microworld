import type { MantineSize } from "@peppermint/ui";

import type { StatusToneMap } from "../columns.types.js";

export interface StatusBadgeProps<TStatus extends string = string> {
  /** The raw enum value as the API sends it. */
  value: TStatus | null | undefined;
  /** The resource's status vocabulary. */
  tones: StatusToneMap<TStatus>;
  size?: MantineSize;
  /**
   * Rendered when `value` is absent or not in `tones`.
   *
   * An unmapped status is shown verbatim in a neutral badge rather than hidden:
   * a new value added server-side must be visible as "something changed", not
   * silently swallowed into an empty cell.
   */
  emptyLabel?: string;
}
