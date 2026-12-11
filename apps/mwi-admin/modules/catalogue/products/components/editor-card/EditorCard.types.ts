import type { ReactNode } from "react";

import type { EditorSection } from "../../products.types";
import type { EditorAnchor } from "../product-editor/ProductEditor.utils";

export interface EditorCardProps {
  /** The card's id on the page — what a blocker or a refused save scrolls to. */
  anchor: EditorAnchor;
  /** The save section whose refusal this card shows. Omit for a card that never fails alone. */
  section?: EditorSection;
  title: string;
  description?: ReactNode;
  /** Right of the title — a count, or the card's one quiet action. */
  action?: ReactNode;
  children: ReactNode;
}
