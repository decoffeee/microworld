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
   * **Read-only after registration.** There is no email-change flow and cannot be
   * one until an outbound email channel exists (`customers` §9). Render it as
   * text, not as a disabled input — a disabled input promises a future edit.
   */
  email: string;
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
 * The login response.
 *
 * `refresh` is an **opaque string, not a JWT** — single-use and rotated on every
 * refresh. Reusing an already-rotated one revokes every session in the family, so
 * it is never cached anywhere but the session store.
 */
export interface LoginResult {
  access: string;
  refresh: string;
  customer: Profile;
}

/** What `POST /customers/refresh/` returns — no profile. */
export interface RefreshResult {
  access: string;
  refresh: string;
}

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
}
