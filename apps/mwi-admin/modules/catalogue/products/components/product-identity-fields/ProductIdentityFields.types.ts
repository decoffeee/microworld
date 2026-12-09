export interface ProductIdentityFieldsProps {
  disabled?: boolean;
  /**
   * `/new`: all four are required, so none get an asterisk (`forms.md` §1 —
   * "mark the minority"; four out of four says nothing). The Basics tab
   * passes `true`: identity is the required minority among mostly-optional
   * fields there.
   */
  withAsterisk?: boolean;
  /** Edit only: the product is live, so a slug change warns (no redirect exists). */
  published?: boolean;
  /** Edit only: the slug as last saved — the warning compares against it. */
  savedSlug?: string;
}
