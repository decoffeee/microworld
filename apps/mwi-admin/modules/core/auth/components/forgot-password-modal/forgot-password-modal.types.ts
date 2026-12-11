export interface ForgotPasswordModalProps {
  opened: boolean;
  onClose: () => void;
  /** Pre-fills the identifier with whatever the sign-in form already holds. */
  initialIdentifier?: string;
}

export interface ForgotFieldsProps {
  refusal?: string;
}
