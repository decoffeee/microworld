import type { TileCount } from "../../overview.types";
import type { CellTone } from "../cell-bar";

/** One part of the whole — a count with its own load state. */
export interface MixPart {
  key: string;
  label: string;
  count: TileCount;
  /** Its ink step in a `split`. Ignored by `rows`, where every bar is ink. */
  tone: CellTone;
}

export interface MixPanelProps {
  title: string;
  /** Where the rows behind the figures live. */
  href: string;
  linkLabel: string;
  /** What is being counted, plural — printed beside the total. */
  unit: string;
  /** The sentence shown when the whole is zero. */
  emptyNote: string;
  parts: MixPart[];
  /**
   * `split` — one bar divided between the parts; for a few parts where the
   * proportion is the point. `rows` — one bar per part against the total; for
   * more parts, or where each is read on its own.
   */
  layout?: "split" | "rows";
}
