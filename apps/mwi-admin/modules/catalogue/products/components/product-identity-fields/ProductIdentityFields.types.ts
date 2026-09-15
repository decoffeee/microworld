export interface ProductIdentityFieldsProps {
  disabled?: boolean;
  /**
   * `/new`: all four are required, so none get an asterisk (`forms.md` §1 —
   * "mark the minority"; four out of four says nothing). The Basics tab
   * passes `true`: identity is the required minority among mostly-optional
   * fields there.
   */
  withAsterisk?: boolean;
}
