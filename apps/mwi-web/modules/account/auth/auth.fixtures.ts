/**
 * Fixtures for the auth endpoints. **Deleted in Phase 8** along with the
 * `FIXTURES_ENABLED` branches that call them.
 *
 * These reproduce the contract's *failure* branches as well as its happy path,
 * because the failure branches are the ones with bespoke UI: a lockout with no
 * `Retry-After`, a weak password, one refusal sentence covering both invalid
 * credentials and a blocked account, and the emailed-code step on a browser that
 * is not trusted yet (the code is always `123456` here).
 */

import { ERROR } from "@/lib/errors";
import { fixtureDelay, fixtureError } from "@/lib/mode";

import type {
  LoginInput,
  LoginResult,
  Profile,
  RegisterInput,
  VerifyLoginInput,
} from "./auth.types";

const FIXTURE_PROFILE: Profile = {
  id: "c0ffee00-1111-4222-8333-444455556666",
  email: "sita@example.com",
  email_verified: true,
  pending_email: "",
  always_require_otp: false,
  name: "Sita Sharma",
  phone: "9801234567",
  gender: "female",
  date_of_birth: "1996-04-12",
  newsletter_opt_in: true,
  marketing_opt_in: false,
  preferred_channel: "email",
  created_at: "2026-08-18T09:00:00Z",
};

/** Emails that trigger a specific failure, so each branch is reachable by hand. */
const LOCKED_EMAIL = "locked@example.com";
const BLOCKED_EMAIL = "blocked@example.com";
const FIXTURE_PASSWORD = "correct-horse-battery";
const FIXTURE_CODE = "123456";
const FIXTURE_TRUST_TOKEN = "fixture-device-trust";
const FIXTURE_CHALLENGE_ID = "5d0c9e7a-2b41-4f5e-9a3c-8e1f6d2b7c40";

/**
 * 202 with no body for a new *and* a known address alike — registration never
 * reveals whether an account exists.
 */
export async function register(input: RegisterInput): Promise<void> {
  if (input.password.length < 12) {
    fixtureError(
      ERROR.CUSTOMERS_PASSWORD_WEAK,
      "That password is too easy to guess.",
      { details: { password: ["This password is too short."] } },
    );
  }

  await fixtureDelay(null);
}

export async function login(input: LoginInput): Promise<LoginResult> {
  if (input.email === LOCKED_EMAIL) {
    // 429 and *no* Retry-After — the one throttle-shaped error in the project
    // that carries no backoff hint. The UI must not show a countdown.
    fixtureError(
      ERROR.CUSTOMERS_ACCOUNT_LOCKED,
      "Too many failed attempts. This account is locked for a short while.",
      { status: 429 },
    );
  }

  if (input.email === BLOCKED_EMAIL || input.password !== FIXTURE_PASSWORD) {
    // Both branches return the *same* code on the real API by design — unknown
    // email, wrong password and a blocked account are indistinguishable, by
    // timing as well as by response.
    fixtureError(
      ERROR.CUSTOMERS_CREDENTIALS_INVALID,
      "Those details do not match an account.",
      { status: 401 },
    );
  }

  if (input.trust_token !== FIXTURE_TRUST_TOKEN) {
    // The right password on an untrusted browser: a code goes out by email.
    fixtureError(
      ERROR.CUSTOMERS_OTP_REQUIRED,
      "A sign-in code was sent to your email.",
      {
        status: 401,
        details: {
          challenge_id: FIXTURE_CHALLENGE_ID,
          expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
      },
    );
  }

  return fixtureDelay<LoginResult>({
    access: "fixture.access.token",
    refresh: "fixture-opaque-refresh-credential",
    customer: { ...FIXTURE_PROFILE, email: input.email },
  });
}

export async function verifyLogin(
  input: VerifyLoginInput,
): Promise<LoginResult> {
  if (input.challenge_id !== FIXTURE_CHALLENGE_ID) {
    fixtureError(
      ERROR.CUSTOMERS_CHALLENGE_INVALID,
      "That sign-in code has expired. Start again.",
    );
  }
  if (input.code !== FIXTURE_CODE) {
    fixtureError(ERROR.CUSTOMERS_OTP_INVALID, "That code is not right.");
  }

  return fixtureDelay<LoginResult>({
    access: "fixture.access.token",
    refresh: "fixture-opaque-refresh-credential",
    trust_token: input.trust_device ? FIXTURE_TRUST_TOKEN : undefined,
    customer: FIXTURE_PROFILE,
  });
}

export async function resendLoginCode(): Promise<void> {
  await fixtureDelay(null, 120);
}

export async function logout(): Promise<void> {
  await fixtureDelay(null, 120);
}

export { FIXTURE_PROFILE };
