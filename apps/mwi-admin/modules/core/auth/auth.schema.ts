import { z } from "zod";

/**
 * Validation for the three identity forms.
 *
 * ## The rule that shapes all of it: presence, not format
 *
 * Nothing here checks the **shape** of a username or a password. A client-side
 * rule that rejects a credential the server would have accepted locks a real
 * person out over a guess about a format nobody documented — and on this door
 * there is no way around it.
 *
 * `authenticate` §9 is explicit that the password rules are *"Django's
 * configured validators (min length 12, common-password, numeric, similarity);
 * **the precise message text is returned in `error.details.new_password`**
 * rather than enumerated here."* So the messages are the server's, rendered
 * verbatim, and this file does not try to anticipate them.
 */

export const signInSchema = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
  /**
   * Not required here, on purpose.
   *
   * The field is empty on the first attempt, and marking it required in this
   * schema would block the first submit of every account that has no MFA at
   * all. It only becomes required once the server has said
   * `AUTH_MFA_REQUIRED`, and **that requirement is enforced in
   * `SignInFields.submit`, not here** — `FormWrapper` captures `validation`
   * once at mount, so there is no swapping this schema for a stricter one when
   * the step appears. `mfaCodeSchema` below is what that guard parses with, so
   * the six-digit rule still lives in one place.
   */
  otpCode: z.string().optional(),
  /** Same reasoning as `otpCode`: checked in `SignInFields.submit`. */
  backupCode: z.string().optional(),
});

/**
 * A backup code: `xxxxx-xxxxx` from a–z and 2–7. The server ignores case,
 * spaces and the dash, so the check does too.
 */
export const backupCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, "").toLowerCase())
    .pipe(
      z
        .string()
        .regex(
          /^[a-z2-7]{10}$/,
          "Enter one of your backup codes, like abcde-23456.",
        ),
    ),
});

/**
 * The six-digit authenticator code.
 *
 * Exactly six digits, because that part *is* documented: §3 says the code is
 * *"a 6-digit numeric TOTP (30-second period, replay-protected)"*. This is the
 * one format rule in the file, and it is safe to enforce because the contract
 * states it rather than implying it.
 *
 * Trimmed, and separators stripped, because authenticator apps display
 * `123 456` and a person copying that pastes the space with it. Rejecting a
 * correct code over a space is the kind of failure nobody debugs.
 */
const codeField = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\d{6}$/, "Enter the six digits from your authenticator app."),
  );

export const mfaCodeSchema = z.object({ code: codeField });

export const mfaDisableSchema = z.object({
  current_password: z.string().min(1, "Enter your current password."),
  code: codeField,
});

/**
 * The password change, and the one client-side rule that earns its place.
 *
 * `current_password` and `new_password` are presence-only — the server owns
 * strength, and it says so in `details.new_password`.
 *
 * `confirm_password` is **not sent anywhere**. It exists because a successful
 * change **revokes every session, including this one** (§7), so the very next
 * thing that happens is a redirect to the door — where a mistyped new password
 * that the person cannot see has locked them out of their own account. The
 * server cannot catch that. This is the only place it can be caught, and it is
 * why the field is here rather than trimmed as a redundancy.
 */
export const passwordChangeSchema = z
  .object({
    current_password: z.string().min(1, "Enter your current password."),
    new_password: z.string().min(1, "Enter a new password."),
    confirm_password: z.string().min(1, "Type the new password again."),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ["confirm_password"],
    message: "The two new passwords do not match.",
  })
  .refine((values) => values.new_password !== values.current_password, {
    path: ["new_password"],
    message: "Choose a password you have not used here before.",
  });

export const mfaPasswordSchema = z.object({
  current_password: z.string().min(1, "Enter your current password."),
});

export const backupCodesRegenerateSchema = z.object({
  current_password: z.string().min(1, "Enter your current password."),
  code: codeField,
});

/** `PATCH me` limits: names ≤ 255, phone ≤ 32. */
export const profileSchema = z.object({
  display_name: z.string().trim().max(255, "Keep it under 255 characters."),
  full_name: z.string().trim().max(255, "Keep it under 255 characters."),
  phone: z.string().trim().max(32, "Keep it under 32 characters."),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email."),
});

/**
 * The strength rules are the server's (Django's validators, min 12) and their
 * messages come back in `details.new_password` — no client rule beyond a match.
 */
export const resetPasswordSchema = z
  .object({
    new_password: z.string().min(1, "Enter a new password."),
    confirm_password: z.string().min(1, "Type the new password again."),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ["confirm_password"],
    message: "The two passwords do not match.",
  });
