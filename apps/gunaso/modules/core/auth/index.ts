export { ModuleSignIn } from "./pages/sign-in";
export { ModulePasswordRenewal } from "./pages/password-renewal";

export {
  authKeys,
  useChangePassword,
  useRevokeSession,
  useSessionUser,
  useSessions,
  useSignIn,
  useSignOut,
} from "./auth.hooks";

export { PasswordFields } from "./components";

export { passwordChangeSchema } from "./auth.schema";

export {
  NO_RESET_NOTICE,
  PASSWORD_CHANGE_CONSEQUENCE,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULE,
  SESSION_LIFETIME_NOTICE,
  SESSION_LIMIT_NOTICE,
  SIGN_IN_REFUSAL,
} from "./auth.constants";

export type {
  AccountSession,
  PasswordChangeValues,
  SessionUser,
  SignInResult,
  SignInValues,
  UserStatus,
} from "./auth.types";
