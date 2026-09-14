export interface ForgotPasswordFieldsProps {
  /**
   * Shown when the request never reached the server, and `undefined` otherwise.
   *
   * Note what this is *not*: an unknown username is not a failure here and never
   * reaches this prop. The screen acknowledges it exactly like a real one, so
   * this slot only ever carries a transport error — which is the one failure
   * where "try again" is a real fix.
   */
  failure?: string;
}
