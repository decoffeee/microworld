/**
 * Public surface of the auth module.
 *
 * **The two screens are not exported yet.** `ModuleSignIn` and `ModuleRegister`
 * are Phase 2's remaining work; they are blocked on the `anti-pattern-gate.sh`
 * exemption from Phase 0, because every Mantine import in this app is rejected
 * until that clause lands. Everything they will be built on is here and working.
 */

export {
  useSessionRestore,
  useIsAuthResolved,
  useIsSignedIn,
  useCustomer,
  useRequireAuth,
  useSignIn,
  useRegister,
  useSignOut,
  CREDENTIALS_REFUSAL,
  LOCKOUT_MESSAGE,
  NO_PASSWORD_RESET_NOTE,
} from "./auth.hooks";

export { customerKeys } from "./auth.keys";

export {
  registerSchema,
  signInSchema,
  zodResolver,
  type RegisterValues,
  type SignInValues,
} from "./auth.schema";

export type {
  Profile,
  LoginResult,
  RefreshResult,
  RegisterInput,
  LoginInput,
  Gender,
  PreferredChannel,
} from "./auth.types";
