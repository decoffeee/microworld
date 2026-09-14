import type { ReactNode } from "react";

export interface PillProps {
  children: ReactNode;
  /** Carries the red square — the board is reading live data. */
  live?: boolean;
  /** The selected option in a group. Ink border. */
  active?: boolean;
  /** Focusable but inert; pair it with a tooltip that says why. */
  disabled?: boolean;
  /** Present → renders a `<button>`; absent → a `<span>`. */
  onClick?: () => void;
}
