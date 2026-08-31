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
