import type { ReactNode } from "react";

import type { MantineColor } from "@peppermint/ui";

import type { ComplaintRecord } from "../../workspace.types";

/**
 * `WorkspaceOverview` itself takes no props — see `overview.tsx`'s doc
 * comment for why it reads `useParams()` directly instead. The interfaces
 * below belong to this page's private subcomponents, which are not exported
 * beyond this folder. The four that grew their own state or data live in
 * `components/` and carry their own `.types.ts`.
 */

export interface SectionCardProps {
  icon: ReactNode;
  title: string;
  /** The card's subject, as a hue. Never decoration — see `SectionCard`. */
  tone: MantineColor;
  children: ReactNode;
}

export interface NarrativeCardProps {
  description: string;
}

export interface StaffSummaryCardProps {
  summary: string;
  onEdit: () => void;
}

export interface ProvenanceCardProps {
  sourceChannel: ComplaintRecord["sourceChannel"];
  sourceReference: string;
  verificationNote: string;
}

export interface ProvenanceRowProps {
  label: string;
  value: string;
}
