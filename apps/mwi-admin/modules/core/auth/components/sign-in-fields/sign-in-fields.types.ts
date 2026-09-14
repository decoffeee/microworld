export interface SignInFieldsProps {
  /**
   * The one refusal sentence, or `undefined` before any attempt.
   *
   * Never the server's own reason for a credential failure. A wrong password, an
   * unknown username, a blocked account and a lockout must be indistinguishable
   * here — the contract returns one code for all four, and distinguishing them
   * would enumerate real accounts for free.
   *
   * Two rejections *are* named, and both only because the password had already
   * been accepted, so saying so reveals nothing: the device ceiling and a bad
   * authenticator code. `signInRefusalFor` owns that table.
   */
  refusal?: string;

  /**
   * Whether the server has asked for an authenticator code.
   *
   * Set after `AUTH_MFA_REQUIRED`, which is **not a failure** — §3 documents
   * one-call and two-call logins as equally valid. Revealing the field in place,
   * with the credentials still filled, is what keeps it from being a second
   * screen that carries a password across a navigation.
   */
  mfaRequired: boolean;

  /**
   * Whether the username is kept for next time.
   *
   * Owned by the page, not this component, because the write happens on a
   * *successful* sign-in — remembering a username that was just refused is the
   * one outcome nobody wants — and success is a thing only the page sees.
   */
  remember: boolean;
  /**
   * Fires when the box is ticked, and once on mount if a username was already
   * remembered — so the box reflects the stored state rather than resetting it.
   */
  onRememberChange: (remember: boolean) => void;
}
