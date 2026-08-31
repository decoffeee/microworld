export interface RegisterActionProps {
  /** Named in the confirmation so the operator sees what they are freezing. */
  complaintTitle: string;
  disabled?: boolean;
  /** Why it is unavailable. Shown on hover and announced when the button is pressed. */
  disabledReason?: string;
  loading?: boolean;
  onRegister: () => void;
}
