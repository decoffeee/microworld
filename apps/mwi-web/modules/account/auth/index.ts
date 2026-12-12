/**
 * Public surface of the auth module: session plumbing and hooks, against the
 * customers contract 3.x (emailed sign-in codes, cookie refresh in
 * staging/production).
 *
 * **There are no sign-in or register screens.** Account UI is out of scope for
 * the storefront for now; everything a screen would need is here.
 */

export {
  useSessionRestore,
  useIsAuthResolved,
  useIsSignedIn,
  useCustomer,
  useRequireAuth,
  useSignIn,
  useVerifySignIn,
  useResendSignInCode,
  useRegister,
  useSignOut,
  CREDENTIALS_REFUSAL,
  LOCKOUT_MESSAGE,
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
  CodeChallenge,
  SignInOutcome,
  RegisterInput,
  LoginInput,
  VerifyLoginInput,
  ResendLoginCodeInput,
  Gender,
  PreferredChannel,
} from "./auth.types";
