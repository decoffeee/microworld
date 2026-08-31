import { z } from "zod";

/**
 * Validation for the "New handoff · draft" form.
 *
 * `bodyId` is intentionally just "non-empty" here — the picker's option list
 * is what enforces sendable-and-has-a-recipient (see `draft-form.tsx`), so a
 * value reaching this schema has already passed that gate. Duplicating the
 * business rule in the schema would let the two drift.
 */
export const forwardingDraftSchema = z.object({
  bodyId: z.string().trim().min(1, "Choose a destination for this handoff."),
  subject: z.string().trim().min(1, "Give the handoff a subject line."),
  message: z
    .string()
    .trim()
    .min(1, "Write the message this body will receive."),
  attachmentIds: z.array(z.string()),
});

export type ForwardingDraftSchema = z.infer<typeof forwardingDraftSchema>;
