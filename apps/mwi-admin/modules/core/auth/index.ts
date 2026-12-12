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
export { ModuleResetPassword } from "./pages/reset-password";

export {
  authKeys,
  isMfaRequired,
  landingFor,
  signInRefusalFor,
  useBackupCodesStatus,
  useChangePassword,
  useMfaDisable,
  useRegenerateBackupCodes,
  useRevokeSessions,
  useSessionRestore,
  useSessions,
  useSessionUser,
  useSignIn,
  useSignOut,
  useUpdateMe,
} from "./auth.hooks";

export {
  backupCodesRegenerateSchema,
  mfaDisableSchema,
  passwordChangeSchema,
  profileSchema,
} from "./auth.schema";

export { returnPathFrom, signInHref } from "./auth.utils";

export {
  APP_NAME,
  authErrorCode,
  authErrorDetails,
  DEVICE_LIMIT_NOTE,
  DEVICES_ACTIVE_ONLY_NOTE,
  FORCE_PASSWORD_CHANGE_PATH,
  MFA_ENROLL_PATH,
  PROFILE_EMAIL_NOTE,
  SECURITY_PATH,
  SIGN_IN_PATH,
  SIGN_IN_REFUSAL,
} from "./auth.constants";

export { AuthFrame } from "./components/auth-frame";
export { BackupCodesPanel } from "./components/backup-codes-panel";
export { CodeField } from "./components/code-field";
export { MfaSetupFlow } from "./components/mfa-setup-flow";
export { PasswordChangeFields } from "./components/password-change-fields";
export { RefusalAlert } from "./components/refusal-alert";

export type { AuthErrorCode } from "./auth.constants";

export type {
  AuthEvent,
  AuthEventType,
  AuthorityType,
  BackupCodesRegenerateValues,
  MfaCodeValues,
  MfaDisableValues,
  MfaEnrollment,
  PasswordChangeValues,
  ProfileValues,
  RevokeRequest,
  RevokeResult,
  Session,
  SessionRevokedReason,
  SignInResult,
  SignInValues,
  User,
} from "./auth.types";
