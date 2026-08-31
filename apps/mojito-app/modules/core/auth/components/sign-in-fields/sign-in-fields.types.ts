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

  /** Which providers to offer above the fields. */
  providers: AuthProvider[];
  /** The provider whose sign-in is in flight, if any. */
  pendingProvider?: AuthProvider;
  onProviderSelect: (provider: AuthProvider) => void;
}
