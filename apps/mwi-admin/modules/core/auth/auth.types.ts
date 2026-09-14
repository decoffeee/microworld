/**
 * The authority tier a staff account carries.
 *
 * Two values, and **`superadmin` is not a superset of `admin`**
 * (`core-INTEGRATION.md` §10). The owner holds superadmin and manages accounts;
 * an admin runs the store and manages no one. `lib/superadmin.ts` is the only
 * place that compares them.
 *
 * A third tier, `staff`, was removed from the backend on 2026-08-18. It is not
 * in this union because no account can carry it — but historical `audit` rows
 * still do, which is why `audit`'s own actor enum keeps it.
 */
export type AuthorityType = "superadmin" | "admin";

/**
 * The signed-in user, as `GET /auth/me/` returns them.
 *
 * **A partial shape, on purpose, until Phase 2.** The real `User` model carries
 * eleven more fields — `display_name`, `phone`, `is_active`,
 * `must_change_password`, `mfa_enabled`, `mfa_enrollment_required`,
 * `last_login`, `created_at` among them (`authenticate` §4) — and Phase 2 types
 * it in full when it rewrites this module against the contract.
 *
 * `authority_type` is here ahead of that because `lib/superadmin.ts` cannot
 * decide anything without it, and the authority gate is Phase 1 work: every
 * later phase hides controls through it.
 */
export interface SessionUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  authority_type: AuthorityType;
}

/**
 * The form's value shape.
 *
 * It carries `Record<string, unknown>` because `FormWrapper`'s generic is
 * constrained to it. This is the one place the repo's "no index signature on a
 * domain type" rule gives way, and it applies to *form values* only, never to
 * an entity — which is why `SessionUser` above is a plain interface.
 */
export interface SignInValues extends Record<string, unknown> {
  username: string;
  password: string;
}

/**
 * The reset request's value shape.
 *
 * One field, and it is the **username** rather than an email address — the same
 * credential the sign-in form takes. Asking for an email here would invent a
 * second lookup key that no API has defined, and would ask a locked-out person
 * to remember which of their addresses the account was opened with. The account
 * already knows where to send the link.
 */
export interface ForgotPasswordValues extends Record<string, unknown> {
  username: string;
}

export interface SignInResult {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}
