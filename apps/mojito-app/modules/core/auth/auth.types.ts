/** The signed-in user, as `GET /auth/me/` would return them. */
export interface SessionUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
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

export interface SignInResult {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}
