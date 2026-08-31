export interface PasswordFieldsProps {
  /**
   * The submit button's label.
   *
   * Named by the caller because the same three fields mean different things in
   * the two places they appear: "Set it and continue" on a forced renewal that
   * unblocks the portal, "Change password" in settings where nothing is blocked.
   */
  submitLabel: string;
}
