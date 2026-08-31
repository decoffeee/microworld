import { z } from "zod";

/**
 * Edit title and summary.
 *
 * Deliberately the only two fields this schema (and the endpoint behind it)
 * accepts — see `editGroup` in `group-detail.api.ts`. No reason field: unlike
 * closing or unlinking, editing the group's own label is not a lifecycle act
 * and carries no consequence to a linked complaint.
 */
export const groupEditSchema = z.object({
  title: z.string().trim().min(1, "Give the group a title."),
  summary: z.string().trim().min(1, "Give the group a summary."),
});
