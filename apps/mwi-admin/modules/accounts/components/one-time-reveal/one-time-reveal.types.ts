export interface OneTimeRevealProps {
  /** The credential itself — always a `temporary_password`, from create or reset. */
  password: string;
  /** Fires when the operator has acknowledged it. The caller closes whatever holds this panel. */
  onDone: () => void;
}
