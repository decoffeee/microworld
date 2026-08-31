import type { AuthProvider } from "../../auth.types";

export interface ProviderButtonsProps {
  /** Which providers to offer, in the order they are shown. */
  providers: AuthProvider[];
  /**
   * The provider whose request is in flight, or `undefined` when none is.
   *
   * One value rather than a boolean per button: two providers cannot be pending
   * at once, and a shape that can express it invites a state where both spin.
   */
  pending?: AuthProvider;
  /** Disables every button — used while the credential form is submitting. */
  disabled?: boolean;
  onSelect: (provider: AuthProvider) => void;
}
