import type { ReactNode } from "react";

export type Step = { label: string; description?: string };

export type StepJumpMode = "always" | "completed-only" | "never";

export interface FormShellProps {
  title: string;
  description?: string;
  onBack: () => void;
  /**
   * Label for the footer's submit button. Defaults to `"Submit"`.
   *
   * Name the consequence (DESIGN.md §1.4). "Submit" is the right word only when
   * the form really does hand something over — on a form that saves a draft, or
   * one whose page also carries an irreversible action, a generic verb invites
   * the operator to confuse the two.
   */
  submitLabel?: string;
  /**
   * Optional guidance in the top-right of the header, shown from `lg` up.
   *
   * There is no default. A standing instruction in shared chrome is wrong on
   * most forms — telling an operator to "fill all fields" contradicts the
   * required markers on a form that is mostly optional — so a form that wants
   * one says what it should say.
   */
  headerHint?: ReactNode;
  steps?: (string | Step)[];
  disabledSteps?: number[];
  showStepper?: boolean;
  showDirtyBanner?: boolean;
  allowStepJump?: StepJumpMode;
  onStepBack?: () => void;
  onStepNext?: () => void;
  onCancel?: () => void;
  iconActive?: ReactNode;
  iconComplete?: ReactNode;
  iconIncomplete?: ReactNode;
  children: ReactNode;
}

export interface FormShellHeaderProps {
  title: string;
  description?: string;
  onBack: () => void;
  hint?: ReactNode;
}

export interface FormShellStepperProps {
  steps: (string | Step)[];
  disabledSteps?: number[];
  allowStepJump?: StepJumpMode;
  iconActive?: ReactNode;
  iconComplete?: ReactNode;
  iconIncomplete?: ReactNode;
}

export interface FormShellFooterProps {
  steps: (string | Step)[];
  submitLabel?: string;
  onStepBack?: () => void;
  onStepNext?: () => void;
  onCancel?: () => void;
}
