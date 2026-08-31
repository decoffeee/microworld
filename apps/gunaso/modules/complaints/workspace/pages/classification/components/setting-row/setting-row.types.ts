import type { ReactNode } from "react";

export interface SettingRowProps {
  /**
   * The setting's name. It is a `<label>` for the control on the right, so the
   * control itself must **not** repeat it — pass `aria-label` there only when
   * the control cannot be wired to this one.
   */
  label: string;
  /** Why this setting exists, or what choosing it costs. One line. */
  description?: string;
  required?: boolean;
  /** The control. Sized by the row, not by itself. */
  children: ReactNode;
  /**
   * Taller controls (a textarea) push the label to the top of the row instead
   * of centring it against a control several lines high.
   */
  align?: "center" | "start";
}
