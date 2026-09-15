import type { MfaEnrollment } from "../../auth.types";

export interface MfaEnrolPanelProps {
  /**
   * The secret and its `otpauth://` URI.
   *
   * **Returned once and never again** (`authenticate` §7): re-enrolling
   * generates a new secret and invalidates any pending one. So this panel is the
   * single moment both values exist, and it renders both — the QR for a camera
   * and the plain secret for anyone typing it into a desktop authenticator.
   */
  enrollment: MfaEnrollment;
  /**
   * Whether the account is the store owner's.
   *
   * Changes only the warning: for an `admin` a lost authenticator is a manager
   * reset, and for a `superadmin` it needs someone with server access
   * (`reset_superadmin_mfa`). Those are very different costs to be told about
   * before committing.
   */
  isSuperadmin: boolean;
}
