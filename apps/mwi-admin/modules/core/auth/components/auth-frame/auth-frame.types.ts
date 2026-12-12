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
  /**
   * Offer "Sign out" in the header band. For the forced gates only: there the
   * person is signed in but cannot reach the console's own sign-out, and on a
   * shared counter machine walking away would leave the next person inside
   * their session.
   */
  allowSignOut?: boolean;
}
