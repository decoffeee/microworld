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

/**
 * An identity provider offered on the door.
 *
 * A closed union rather than a string, so adding a provider is a type error
 * everywhere it needs a label and an icon, instead of a silently unlabelled
 * button.
 */
export type AuthProvider = "google" | "apple";

/** One panel of the brand aside's rotating copy. */
export interface AuthSlide {
  title: string;
  body: string;
}
