export interface CodeFieldProps {
  /**
   * The form field's dot-path.
   *
   * Two, because the API names the same value differently per endpoint:
   * **`otpCode`** on the sign-in form (sent as `otp_code`) and **`code`** on the
   * enrolment and disable forms. `authenticate` §3 calls that split "by design".
   */
  name: "otpCode" | "code";
  /** Focus on mount — true only where the field is the reason the screen changed. */
  autoFocus?: boolean;
  disabled?: boolean;
}
