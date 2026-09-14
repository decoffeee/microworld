/**
 * The customer identity endpoints — `customers/INTEGRATION.md` §7.
 *
 * Four routes, three of them **public**: register, login and refresh need no
 * token; logout needs one. This app talks to the customer issuer only; a staff
 * token here returns `AUTHENTICATION_FAILED`.
 *
 * `refresh` is not here on purpose — it lives in `lib/api.ts`, because the 401
 * interceptor owns it and it must be single-flight. Calling it from a module would
 * race the interceptor and risk a reuse revocation.
 */

import { post } from "@/lib/api";
import { FIXTURES_ENABLED } from "@/lib/mode";

import * as fixtures from "./auth.fixtures";
import type {
  LoginInput,
  LoginResult,
  Profile,
  RegisterInput,
} from "./auth.types";

/**
 * `POST /customers/register/` → **201 Profile, and no tokens.** The shopper has to
 * log in as a second step; there is no auto-sign-in on the contract.
 *
 * Throttled **10/hour/IP** — the tightest limit in the project, and per *IP*, not
 * per account. A shared NAT (a café, a campus, an office) can lock out shoppers who
 * have done nothing wrong, so `Retry-After` has to be surfaced plainly rather than
 * as a generic "try again later" (open question #22).
 *
 * The account is live immediately: there is no email verification, because there is
 * no outbound email channel at all.
 */
export async function register(input: RegisterInput): Promise<Profile> {
  if (FIXTURES_ENABLED) return fixtures.register(input);
  return post<Profile>("/customers/register/", input);
}

/**
 * `POST /customers/login/` → LoginResult. Throttled 20/min/IP.
 *
 * `device_id` is required and must be the *same* string on every login from this
 * browser: the backend replaces a prior session on the same device rather than
 * accumulating one per login, and evicts the least-recently-used session when a
 * sixth device signs in. See `stores/auth.ts` → `getDeviceId`.
 *
 * Five failures trip a 15-minute lockout, reported as `CUSTOMERS_ACCOUNT_LOCKED`
 * (429) — the one 429 in the project with **no `Retry-After`**.
 */
export async function login(input: LoginInput): Promise<LoginResult> {
  if (FIXTURES_ENABLED) return fixtures.login(input);
  return post<LoginResult>("/customers/login/", input);
}

/**
 * `POST /customers/logout/` — revokes the calling session server-side. Other
 * devices are untouched.
 *
 * The local session is cleared whether or not this succeeds: a shopper who clicks
 * sign-out must end up signed out locally even if the network drops, and the
 * server-side token expires on its own anyway.
 */
export async function logout(): Promise<void> {
  if (FIXTURES_ENABLED) return fixtures.logout();
  await post<unknown>("/customers/logout/");
}
