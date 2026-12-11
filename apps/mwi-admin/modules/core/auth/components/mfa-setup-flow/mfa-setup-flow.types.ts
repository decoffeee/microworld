export interface MfaSetupFlowProps {
  username: string;
  /** Changes the warnings: an owner's lost authenticator needs server access. */
  isSuperadmin: boolean;
  /** After the codes are saved and the session user is re-read. */
  onFinished?: () => void;
  /** Leave the flow before it starts (from `/security`). Omitted on the forced gate. */
  onCancel?: () => void;
}

export type PasswordStepProps = Pick<
  MfaSetupFlowProps,
  "isSuperadmin" | "onCancel"
>;
