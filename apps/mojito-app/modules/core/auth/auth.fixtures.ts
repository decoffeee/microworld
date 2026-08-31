import type {
  AuthProvider,
  ForgotPasswordValues,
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
export const DEMO_PASSWORD = "mojito";

const DEMO_USER = {
  id: "1",
  username: DEMO_USERNAME,
  email: "admin@mojito.local",
  fullName: "Mojito Admin",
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
 * Provider sign-in always succeeds here.
 *
 * Unlike the password path there is no credential to get wrong, so there is no
 * equivalent of the fixed demo pair — the real failures are a dismissed popup, a
 * denied consent screen, or an unlinked account, and none of those has a
 * meaningful stand-in that is not just a coin flip.
 *
 * **Known gap:** `PROVIDER_REFUSAL` is therefore wired but unreachable under
 * fixtures. The path exists and is correct; it cannot be exercised until the
 * real flow lands. Do not "fix" this by failing one provider at random — a door
 * that rejects Apple every time because a fixture said so is worse than an
 * error state nobody has seen yet.
 */
export function providerSignInFixture(provider: AuthProvider): SignInResult {
  return {
    accessToken: `fixture-access-token-${provider}`,
    refreshToken: `fixture-refresh-token-${provider}`,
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
