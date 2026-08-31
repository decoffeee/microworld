export interface SignInFieldsProps {
  /**
   * The one generic refusal sentence, or `undefined` before any attempt.
   *
   * Never the server's own reason. A wrong password, an unknown username, and a
   * disabled account must be indistinguishable here.
   */
  refusal?: string;
}
