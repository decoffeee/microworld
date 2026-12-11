/**
 * The customer identity endpoints — `customers/INTEGRATION.md` §7 (contract 3.x).
 *
 * Register, login, login/verify and login/resend are **public**; logout needs a
 * customer token. This app talks to the customer issuer only; a staff token here
 * returns `AUTHENTICATION_FAILED`.
 *
 * Login and verify go out with `SESSION_CALL`: credentials included (in
 * staging/production the refresh and device-trust credentials are HttpOnly
 * cookies), and never through the 401 refresh handler (`CUSTOMERS_OTP_REQUIRED`
 * is a 401 too). Logout sends credentials but may refresh first.
 *
 * `refresh` is not here on purpose — it lives in `lib/api.ts`, because the 401
 * interceptor owns it and it must be single-flight. Calling it from a module would
 * race the interceptor and risk a reuse revocation.
 */

import { SESSION_CALL, post } from "@/lib/api";
import { FIXTURES_ENABLED } from "@/lib/mode";

import * as fixtures from "./auth.fixtures";
import type {
  LoginInput,
  LoginResult,
  RegisterInput,
  ResendLoginCodeInput,
  VerifyLoginInput,
} from "./auth.types";

/**
 * `POST /customers/register/` → **202, empty `data`**, whether or not the address
 * already had an account. A new address gets an unverified account and a
 * verification link; a known one gets a "you already have an account" email.
 * The screen must always say "check your email" and never hint which happened.
 *
 * Throttled **10/hour/IP** — per IP, so a shared NAT can trip it; surface
 * `Retry-After` plainly.
 */
export async function register(input: RegisterInput): Promise<void> {
  if (FIXTURES_ENABLED) return fixtures.register(input);
  await post<Record<string, never>>("/customers/register/", input);
}

/**
 * `POST /customers/login/` → LoginResult on a trusted device, otherwise a 401
 * `CUSTOMERS_OTP_REQUIRED` whose `details` is the code challenge. Throttled
 * 20/min/IP; JSON body only.
 *
 * `device_id` is required and must be the *same* string on every login from this
 * browser: the backend replaces a prior session on the same device rather than
 * accumulating one per login, and evicts the least-recently-used session when a
 * sixth device signs in. See `stores/auth.ts` → `getDeviceId`.
 *
 * Five failures lock the address for 15 minutes: `CUSTOMERS_ACCOUNT_LOCKED`
 * (429, no `Retry-After`, `details.locked_until` says when it ends).
 */
export async function login(input: LoginInput): Promise<LoginResult> {
  if (FIXTURES_ENABLED) return fixtures.login(input);
  return post<LoginResult>("/customers/login/", input, SESSION_CALL);
}

/**
 * `POST /customers/login/verify/` — finishes a login with the emailed 6-digit
 * code → LoginResult (plus `trust_token` in development when trusting). The code
 * also marks the email verified.
 */
export async function verifyLogin(
  input: VerifyLoginInput,
): Promise<LoginResult> {
  if (FIXTURES_ENABLED) return fixtures.verifyLogin(input);
  return post<LoginResult>("/customers/login/verify/", input, SESSION_CALL);
}

/**
 * `POST /customers/login/resend/` → 202. Replaces the code for the same
 * challenge; at most 3 resends a code and 5 codes an hour
 * (`CUSTOMERS_OTP_RATE_LIMITED`).
 */
export async function resendLoginCode(
  input: ResendLoginCodeInput,
): Promise<void> {
  if (FIXTURES_ENABLED) return fixtures.resendLoginCode();
  await post<Record<string, never>>("/customers/login/resend/", input);
}

/**
 * `POST /customers/logout/` — revokes the calling session server-side and clears
 * the refresh cookie. Other devices are untouched.
 *
 * The local session is cleared whether or not this succeeds: a shopper who clicks
 * sign-out must end up signed out locally even if the network drops.
 */
export async function logout(): Promise<void> {
  if (FIXTURES_ENABLED) return fixtures.logout();
  // Credentials, but not `SESSION_CALL`: logout needs a live access token, so an
  // expired one must be refreshed first. Skipping that would leave the server
  // session and its cookie alive after the shopper chose to sign out.
  await post<unknown>("/customers/logout/", undefined, {
    withCredentials: true,
  });
}
