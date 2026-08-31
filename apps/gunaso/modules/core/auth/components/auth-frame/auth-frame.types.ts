import type { ReactNode } from "react";

export interface AuthFrameProps {
  /** The page's own heading, e.g. `"Sign in"`. */
  title: string;
  /** One line under the heading. Optional — the sign-in page has none. */
  description?: ReactNode;
  children: ReactNode;
  /** Rendered under the card, outside its border. */
  footer?: ReactNode;
}
