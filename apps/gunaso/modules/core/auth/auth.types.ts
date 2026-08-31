/**
 * The account lifecycle, from `authenticate.User.status`.
 *
 * Four of the six are non-signable. They are listed because the *service* knows
 * which one applies — not because any screen may show it. See `SIGN_IN_REFUSAL`
 * in `auth.constants.ts`.
 */
export type UserStatus =
  "provisioned" | "active" | "mfa_pending" | "locked" | "disabled" | "archived";

/** The signed-in operator, as `GET /auth/me/` returns them. */
export interface SessionUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  status: UserStatus;
  /**
   * Authorisation is two booleans, not roles — there is no permission model in
   * this release. `isStaff` is the application; `isSuperuser` is the console.
   *
   * The staff portal never renders an administrator control. It uses this only
   * to decide whether to offer a "open in console" deep link at all.
   */
  isStaff: boolean;
  isSuperuser: boolean;
  /**
   * Set by an administrator when they hand over a password.
   *
   * **Nothing on the server enforces it — the portal does.** Which is why the
   * flag is honoured at the one place every session begins, and never ignored
   * because a redirect was inconvenient.
   */
  mustChangePassword: boolean;
  lastLogin: string | null;
}

/** One live session of this account, from `GET /auth/sessions/`. */
export interface AccountSession {
  id: string;
  /** Browser and platform, parsed from the user agent by the API. */
  device: string;
  ipAddress: string;
  signedInAt: string;
  lastActiveAt: string;
  /** The session this page is being read from. It has no "End" control. */
  isCurrent: boolean;
  /**
   * The session has been refreshed since it was created.
   *
   * A refreshed session is **live, not expired** — the wireframe calls this out
   * because "rotated" reads like a past-tense failure and it is the opposite.
   */
  hasRefreshed: boolean;
}

/**
 * Both form shapes carry `Record<string, unknown>` because `FormWrapper`'s
 * generic is constrained to it — the same reason `ComplaintFormValues` does.
 * This is the one place the repo's "no index signature on a domain type" rule
 * gives way, and it applies to *form values* only, never to an entity.
 */
export interface SignInValues extends Record<string, unknown> {
  username: string;
  password: string;
}

export interface PasswordChangeValues extends Record<string, unknown> {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface SignInResult {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}
