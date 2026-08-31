import type { ReactNode } from "react";

export interface HandoffCardProps {
  complaintId: string;
  /** `null` when unclassified — a real, expected state, not an error. */
  classificationId: string | null;
  isDraft: boolean;
}

/** The two query-owning bodies, which mount only once their branch is taken. */
export interface HandoffBodyProps {
  complaintId: string;
}

/** One half of the card: a titled row with a link into its own tab. */
export interface HandoffHalfProps {
  icon: ReactNode;
  title: string;
  body: ReactNode;
  href: string;
  linkLabel: string;
}
