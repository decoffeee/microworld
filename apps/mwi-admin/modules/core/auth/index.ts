/**
 * The auth module's public surface.
 *
 * Only what is here is importable from `@/modules/core/auth`. Two consumers
 * outside the module depend on that: `stores/authStore.ts` imports `User`, and
 * `layouts/admin-layout` imports the gate's hooks and route constants — so
 * widening this barrel widens what they can reach.
 */

export { ModuleSignIn } from "./pages/sign-in";
export { ModuleForcePasswordChange } from "./pages/force-password-change";
export { ModuleMfaEnroll } from "./pages/mfa-enroll";

export {
  authKeys,
  isMfaRequired,
  landingFor,
  signInRefusalFor,
  useChangePassword,
  useMfaDisable,
  useMfaEnroll,
  useMfaVerify,
  useRevokeSessions,
  useSessionRestore,
  useSessions,
  useSessionUser,
  useSignIn,
  useSignOut,
} from "./auth.hooks";

export {
  mfaCodeSchema,
  mfaDisableSchema,
  passwordChangeSchema,
  signInSchema,
} from "./auth.schema";

export {
  APP_NAME,
  authErrorCode,
  authErrorDetails,
  DEVICE_LIMIT_NOTE,
  DEVICES_ACTIVE_ONLY_NOTE,
  FORCE_PASSWORD_CHANGE_PATH,
  MFA_ENROLL_PATH,
  MFA_NO_BACKUP_CODES,
  MFA_NO_BACKUP_CODES_SUPERADMIN,
  MFA_SECRET_ONE_SHOT,
  PROFILE_READ_ONLY_NOTE,
  SECURITY_PATH,
  SIGN_IN_PATH,
  SIGN_IN_REFUSAL,
} from "./auth.constants";

export { AuthFrame } from "./components/auth-frame";
export { CodeField } from "./components/code-field";
export { MfaEnrolPanel } from "./components/mfa-enrol-panel";
export { PasswordChangeFields } from "./components/password-change-fields";
export { RefusalAlert } from "./components/refusal-alert";

export type { AuthErrorCode } from "./auth.constants";

export type {
  AuthEvent,
  AuthEventType,
  AuthorityType,
  MfaCodeValues,
  MfaDisableValues,
  MfaEnrollment,
  PasswordChangeValues,
  RevokeRequest,
  RevokeResult,
  Session,
  SessionRevokedReason,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";
