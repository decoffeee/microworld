import type { ReactNode } from "react";

export interface MaybeLinkProps {
  /** The route. `undefined` renders the label as text — see the component. */
  href?: string;
  children: ReactNode;
  /** The secondary voice: grey text over a hairline. */
  quiet?: boolean;
}
