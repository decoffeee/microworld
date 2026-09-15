import type { ReactNode } from "react";

export interface LayoutForcedProps {
  /** The forced gate being framed — the password change, or MFA enrolment. */
  children: ReactNode;
}
