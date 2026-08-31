import type { ReactNode } from "react";

export interface FormSectionProps {
  /** Names the group in the operator's words — "Who complained", not "Complainant". */
  title: ReactNode;
  /** One line of orientation, when the title alone leaves a question open. */
  description?: ReactNode;
  /** Right-aligned slot on the title row — a count, a toggle, a quiet action. */
  action?: ReactNode;
  /** Vertical gap between the fields inside this section. Defaults to `"md"`. */
  gap?: string | number;
  children: ReactNode;
}
