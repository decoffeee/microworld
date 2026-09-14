/**
 * Validation for the two auth forms.
 *
 * Client-side validation here exists to catch the mistakes that would otherwise
 * cost a round trip *and a rate-limit slot* — registration is throttled 10/hour per
 * IP, so a mistyped email that the server rejects burns 10% of a shared network's
 * hourly budget. It is not a substitute for the server's own validation, and
 * `VALIDATION_ERROR` field messages from the API are still rendered on the inputs.
 */

import { z } from "zod";

/**
 * Minimum 12 characters, matching the backend's own validator so a password the
 * shopper has already typed is not rejected after the fact
 * (`CUSTOMERS_PASSWORD_WEAK`). The other Django validators — common-password and
 * numeric-only checks — run against a word list this client does not have, so those
 * failures can only surface from the server.
 */
const PASSWORD_MIN = 12;

export const passwordField = z
  .string()
  .min(PASSWORD_MIN, `At least ${PASSWORD_MIN} characters.`);

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Tell us what to call you."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("That does not look like an email."),
  password: passwordField,
  phone: z.string().trim().optional(),
  newsletter_opt_in: z.boolean(),
  marketing_opt_in: z.boolean(),
});

export type RegisterValues = z.infer<typeof registerSchema>;

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("That does not look like an email."),
  // Deliberately only "required" — a length rule here would tell an attacker the
  // minimum, and would reject a legacy password the server would still accept.
  password: z.string().min(1, "Enter your password."),
});

export type SignInValues = z.infer<typeof signInSchema>;

/**
 * Adapts a Zod schema to `@mantine/form`'s validate shape.
 *
 * This app has no `FormWrapper` (it does not use `@peppermint/admin`), so the
 * Zod↔Mantine bridge lives here and every form in the app uses it.
 */
export function zodResolver<T extends z.ZodTypeAny>(schema: T) {
  return (values: unknown): Record<string, string> => {
    const result = schema.safeParse(values);
    if (result.success) return {};

    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join(".");
      // First message per field wins — a stack of messages under one input is
      // noise, and the first is the one the shopper can act on.
      if (path && !(path in errors)) errors[path] = issue.message;
    }
    return errors;
  };
}
