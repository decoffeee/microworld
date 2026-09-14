/**
 * Fixtures for the auth endpoints. **Deleted in Phase 8** along with the
 * `FIXTURES_ENABLED` branches that call them.
 *
 * These reproduce the contract's *failure* branches as well as its happy path,
 * because the failure branches are the ones with bespoke UI: a lockout with no
 * `Retry-After`, a taken email, a weak password, and one refusal sentence covering
 * both invalid credentials and a blocked account.
 */

import { ERROR } from "@/lib/errors";
import { fixtureDelay, fixtureError } from "@/lib/mode";

import type {
  LoginInput,
  LoginResult,
  Profile,
  RegisterInput,
} from "./auth.types";

const FIXTURE_PROFILE: Profile = {
  id: "c0ffee00-1111-4222-8333-444455556666",
  email: "sita@example.com",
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
const TAKEN_EMAIL = "taken@example.com";
const LOCKED_EMAIL = "locked@example.com";
const BLOCKED_EMAIL = "blocked@example.com";
const FIXTURE_PASSWORD = "correct-horse-battery";

export async function register(input: RegisterInput): Promise<Profile> {
  if (input.email === TAKEN_EMAIL) {
    fixtureError(
      ERROR.CUSTOMERS_EMAIL_TAKEN,
      "An account with that email already exists.",
      { details: { email: ["An account with that email already exists."] } },
    );
  }

  if (input.password.length < 12) {
    fixtureError(
      ERROR.CUSTOMERS_PASSWORD_WEAK,
      "That password is too easy to guess.",
      { details: { password: ["This password is too short."] } },
    );
  }

  return fixtureDelay<Profile>({
    ...FIXTURE_PROFILE,
    email: input.email,
    name: input.name,
    phone: input.phone ?? "",
    newsletter_opt_in: input.newsletter_opt_in ?? false,
    marketing_opt_in: input.marketing_opt_in ?? false,
  });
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

  return fixtureDelay<LoginResult>({
    access: "fixture.access.token",
    refresh: "fixture-opaque-refresh-credential",
    customer: { ...FIXTURE_PROFILE, email: input.email },
  });
}

export async function logout(): Promise<void> {
  await fixtureDelay(null, 120);
}

export { FIXTURE_PROFILE };
