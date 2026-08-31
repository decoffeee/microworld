export interface SignInFieldsProps {
  /**
   * The one generic refusal sentence, or `undefined` before any attempt.
   *
   * Never the server's own reason. Wrong password, unknown username, and an
   * account that is locked or disabled must be indistinguishable here.
   */
  refusal?: string;
}
