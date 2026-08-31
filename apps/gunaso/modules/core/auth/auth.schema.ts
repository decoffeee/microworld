import { z } from "zod";

import { PASSWORD_MIN_LENGTH, PASSWORD_RULE } from "./auth.constants";

/**
 * Sign-in validation is deliberately thin: presence only.
 *
 * Nothing here checks the *shape* of a username or password. A client-side rule
 * that rejects a credential the server would have accepted locks a real operator
 * out of a government system over a guess about a format nobody documented.
 */
export const signInSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});

/**
 * Password change / renewal.
 *
 * The minimum length is checked here because the operator is *choosing* the
 * value — telling them the rule before they commit is help, where guessing at a
 * credential they already hold is not.
 */
export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(PASSWORD_MIN_LENGTH, PASSWORD_RULE),
    confirmPassword: z.string().min(1, "Type the new password again."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two passwords do not match.",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password you have not used here before.",
  });
