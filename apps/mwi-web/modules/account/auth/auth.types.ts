/**
 * Customer identity types, from `customers/INTEGRATION.md` §4.
 *
 * This app authenticates against the **customer** issuer (`/api/v1/customers/*`),
 * not the staff one (`/api/v1/auth/*`) that `mwi-admin` uses. The two issuers'
 * tokens are disjoint and each surface rejects the other's.
 */

/** `Profile.gender` — `unspecified` is a real value, not "not answered yet". */
export type Gender = "male" | "female" | "other" | "unspecified";

/** `Profile.preferred_channel` — how the store may contact this shopper. */
export type PreferredChannel = "email" | "sms" | "phone";

export interface Profile {
  id: string;
  /**
   * Read-only here: an address changes through `me/email/` (a confirmation link
   * goes to the new address first). Render it as text, not as a disabled input.
   */
  email: string;
  /** Must be `true` before checkout. Set by the verify link or a login code. */
  email_verified: boolean;
  /** A requested new address awaiting its link; `""` when none, never `null`. */
  pending_email: string;
  /** The shopper asked for an emailed code on every sign-in, trusted device or not. */
  always_require_otp: boolean;
  name: string;
  phone: string;
  gender: Gender;
  /** Plain `YYYY-MM-DD`, not a timestamp. Optional. */
  date_of_birth?: string | null;
  newsletter_opt_in: boolean;
  marketing_opt_in: boolean;
  preferred_channel: PreferredChannel;
  created_at: string;
}

/**
 * The login response, from `login/` on a trusted device or from `login/verify/`.
 *
 * `refresh` and `trust_token` are **development only**. Staging and production
 * never put them in a body: both travel as HttpOnly cookies scoped to
 * `/api/v1/customers/`, which is why every session call sends credentials.
 *
 * `refresh` is an **opaque string, not a JWT** — single-use and rotated on every
 * refresh. Reusing an already-rotated one revokes every session in the family.
 */
export interface LoginResult {
  access: string;
  refresh?: string;
  /** Only after `login/verify/` with `trust_device: true`, in development. */
  trust_token?: string;
  customer: Profile;
}

/** What `POST /customers/refresh/` returns — no profile; `refresh` in development only. */
export interface RefreshResult {
  access: string;
  refresh?: string;
}

/**
 * The emailed-code challenge. Arrives in `error.details` of the 401
 * `CUSTOMERS_OTP_REQUIRED` that `login/` answers on an untrusted device. It lives
 * 10 minutes and allows 5 wrong codes.
 */
export interface CodeChallenge {
  challenge_id: string;
  expires_at: string;
}

/**
 * What a sign-in attempt produced: a session, or the code step. The code step is
 * the normal outcome on a new browser, not an error.
 */
export type SignInOutcome =
  | { kind: "signed-in"; result: LoginResult }
  | { kind: "code-required"; challenge: CodeChallenge };

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  phone?: string;
  gender?: Gender;
  date_of_birth?: string;
  newsletter_opt_in?: boolean;
  marketing_opt_in?: boolean;
  preferred_channel?: PreferredChannel;
}

export interface LoginInput {
  email: string;
  password: string;
  /** Client-chosen, stable per browser. See `stores/auth.ts` → `getDeviceId`. */
  device_id: string;
  device_name?: string;
  /** Development only: the value `login/verify/` returned when trusting this device. */
  trust_token?: string;
}

/** `POST /customers/login/verify/`. `device_id` must be the one sent to `login/`. */
export interface VerifyLoginInput {
  challenge_id: string;
  /** Six digits. */
  code: string;
  device_id: string;
  /** Skip the code on this browser for 90 days. */
  trust_device?: boolean;
}

/** `POST /customers/login/resend/`: a fresh code for the same challenge. */
export interface ResendLoginCodeInput {
  challenge_id: string;
  device_id: string;
}
