import type { AuthProvider } from "../../auth.types";

export interface SignInFieldsProps {
  /**
   * The one generic refusal sentence, or `undefined` before any attempt.
   *
   * Never the server's own reason. A wrong password, an unknown username, and a
   * disabled account must be indistinguishable here — and so must a dismissed
   * provider popup and an unlinked provider account.
   *
   * Both sign-in paths report through this one slot deliberately. A person who
   * pressed "Continue with Google" and then typed a password should not have to
   * work out which of two error areas is talking to them.
   */
  refusal?: string;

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

  /** Which providers to offer above the fields. */
  providers: AuthProvider[];
  /** The provider whose sign-in is in flight, if any. */
  pendingProvider?: AuthProvider;
  onProviderSelect: (provider: AuthProvider) => void;
}
