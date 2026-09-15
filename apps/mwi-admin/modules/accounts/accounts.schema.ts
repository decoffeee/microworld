import { z } from "zod";

/**
 * Validation for the two accounts forms.
 *
 * ## Presence, not strength — for the same reason `core/auth`'s schemas skip it
 *
 * `authenticate` §9: password rules are Django's configured validators, and
 * "the precise message text is returned in `error.details.password`" for this
 * endpoint (`error.details.new_password` on the self-service one — the key
 * differs, which is exactly why `accounts.constants.ts` reads its own error
 * code table rather than reusing `core/auth`'s field-name assumption). A
 * client-side strength rule here would reject a password the server accepts,
 * on a field that is **optional in the first place** — so there is none.
 *
 * `optionalEmail` is copied from `company.schema.ts` rather than imported: it
 * is three lines, and importing across a module boundary for three lines is
 * the kind of coupling `.claude/CLAUDE.md`'s package-direction rule exists to
 * prevent one folder up from packages.
 */

const optionalEmail = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || z.string().email().safeParse(value).success,
    {
      error: "Enter a valid email address.",
    },
  );

/**
 * The create modal. `authority_type` is not validated here — the form never
 * lets it be anything but `"admin"`, so there is nothing for a schema to
 * catch.
 */
export const createAccountSchema = z.object({
  username: z.string().trim().min(1, { error: "Enter a username." }),
  display_name: z.string().trim(),
  full_name: z.string().trim(),
  email: optionalEmail,
  phone: z.string().trim(),
  password: z.string(),
});

/** The profile section on `/accounts/[id]` — the four fields the endpoint accepts. */
export const updateAccountSchema = z.object({
  display_name: z.string().trim().min(1, { error: "Enter a display name." }),
  full_name: z.string().trim(),
  email: optionalEmail,
  phone: z.string().trim(),
});
