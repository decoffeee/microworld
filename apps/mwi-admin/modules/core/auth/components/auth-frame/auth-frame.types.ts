import type { ReactNode } from "react";

export interface AuthFrameProps {
  /** The page's own heading, e.g. `"Log in to"`. */
  title: string;
  /**
   * An opening line above the heading, e.g. `"It's nice to see you again!"`.
   *
   * Passing it also moves the product name inline with `title` rather than onto
   * its own line — see `AuthShellProps.headingLead`.
   */
  lead?: string;
  /** One line under the heading. */
  description?: ReactNode;
  children: ReactNode;
  /** Rendered under the card, outside its border. */
  footer?: ReactNode;
}
