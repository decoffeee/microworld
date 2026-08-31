import { z } from "zod";

/**
 * Validation for the complaint draft form.
 *
 * Deliberately permissive on the narrative. A complaint is transcribed from a
 * person who is often upset, on a phone line, in a hurry — and UC-008 is
 * explicit that poor or abusive content is preserved rather than filtered. The
 * only things refused here are the two the *backend* will refuse, so the
 * operator learns it at the keyboard instead of after a round trip.
 */

/** Personal fields that an anonymous complaint may not carry. */
const IDENTITY_FIELDS = [
  "complainantName",
  "complainantPhone",
  "complainantEmail",
] as const;

export const complaintFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(
        1,
        "Give the complaint a title — it is one of the two things search matches.",
      )
      .max(
        200,
        "Keep the title under 200 characters; the detail belongs in the description.",
      ),
    description: z
      .string()
      .trim()
      .min(1, "Record what the complainant reported, in their own words."),
    staffSummary: z.string(),
    sourceChannel: z.enum([
      "phone",
      "walk_in",
      "email",
      "postal",
      "web_form",
      "social_media",
      "qr_code",
      "referral",
      "other",
    ]),
    sourceReference: z.string(),
    verificationNote: z.string(),
    identityMode: z.enum(["anonymous", "confidential", "identified"]),
    complainantName: z.string(),
    complainantPhone: z.string(),
    // Not `.email()` on an empty string: the field is optional, and an eager
    // format error on a box the operator has not reached yet is noise.
    complainantEmail: z
      .string()
      .refine(
        (value) => value === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),
        "Enter an email like ram@example.com, or leave it blank.",
      ),
    onBehalfOf: z.string(),
  })
  // The backend refuses this outright with COMPLAINTS_IDENTITY_MODE_INVALID.
  // Catching it here means the operator sees which field is the problem rather
  // than a form-level rejection after a round trip — and the message says what
  // to do, because there are two valid ways out and the operator picks.
  .superRefine((values, ctx) => {
    if (values.identityMode !== "anonymous") return;

    for (const field of IDENTITY_FIELDS) {
      if (values[field].trim() !== "") {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message:
            "An anonymous complaint cannot carry personal details. Clear this field, or switch to Confidential to record it without exposing it.",
        });
      }
    }
  });

export type ComplaintFormSchema = z.infer<typeof complaintFormSchema>;
