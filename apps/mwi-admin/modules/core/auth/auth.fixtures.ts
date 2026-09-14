import type {
  ForgotPasswordValues,
  SessionUser,
  SignInResult,
  SignInValues,
} from "./auth.types";

/**
 * The stand-in for the auth backend.
 *
 * There is no server yet, so this file *is* the server. It is deliberately the
 * only file in the module that knows the data is fabricated — `auth.api.ts`
 * above it has the real function signatures, and nothing above *that* knows at
 * all. Delete this file when the API lands.
 *
 * No artificial latency. A fake delay would make the button's pending state
 * look better than it will behave against a real network.
 */

/**
 * The one credential that signs in.
 *
 * A fixed pair rather than "accept anything", so the refusal path is reachable
 * and the sign-in screen's error state can actually be seen. Both are shown on
 * the screen itself (see `DEMO_CREDENTIAL_NOTE`) — there is nothing to protect
 * here, and a door with no key is worse than one with a posted key.
 */
export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "microworld";

const DEMO_USER: SessionUser = {
  id: "1",
  username: DEMO_USERNAME,
  email: "admin@microworld.local",
  fullName: "Microworld Admin",
  // The owner's tier, so the superadmin-gated controls are reachable while the
  // build is fixtures-backed. Phase 2 makes this the server's answer, and the
  // moment it does, an `admin` fixture is the more useful default for testing
  // what an admin actually sees.
  authority_type: "superadmin",
};

export function signInFixture(values: SignInValues): SignInResult {
  const matches =
    values.username.trim() === DEMO_USERNAME &&
    values.password === DEMO_PASSWORD;

  if (!matches) {
    // The real API distinguishes an unknown username from a wrong password.
    // This one deliberately does not, and neither does the screen above it.
    throw new Error("invalid_credentials");
  }

  return {
    accessToken: "fixture-access-token",
    refreshToken: "fixture-refresh-token",
    user: DEMO_USER,
  };
}

/**
 * A reset request that accepts every username, including ones that do not exist.
 *
 * That is not laziness in the fixture — it is the contract. The endpoint's
 * answer is "accepted", never "that account exists", because a reset form that
 * distinguishes them is the cheapest account-enumeration oracle there is: it
 * needs no password at all. The screen shows `RESET_ACKNOWLEDGEMENT` either way,
 * and this fixture behaves the way the real endpoint is required to.
 */
export function resetRequestFixture(_values: ForgotPasswordValues): void {
  return undefined;
}

export function meFixture() {
  return DEMO_USER;
}
