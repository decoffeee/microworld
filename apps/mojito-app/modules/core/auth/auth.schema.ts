import { z } from "zod";

/**
 * Sign-in validation is deliberately thin: presence only.
 *
 * Nothing here checks the *shape* of a username or password. A client-side rule
 * that rejects a credential the server would have accepted locks a real user
 * out over a guess about a format nobody documented.
 */
export const signInSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});

/**
 * Same rule, one field.
 *
 * Presence only, and for a stronger reason than on the sign-in form: this is the
 * screen a locked-out person reaches, and a validation error is one more thing
 * standing between them and the way back in. The server decides whether the
 * username exists — and, per `auth.api.ts`, does not say.
 */
export const forgotPasswordSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
});
