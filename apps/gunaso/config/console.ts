/**
 * Where the administrator console lives, and the deep links into it.
 *
 * `apps/gunaso-admin` is a **separate deployment on a separate origin**, not a
 * route in this app. That is why every helper here returns an absolute URL and
 * why the call sites use a plain anchor with `target="_blank"` rather than
 * `next/link`: a client navigation to a path this app does not have renders a
 * 404 inside the portal, which an operator reads as "the record is missing"
 * rather than "that lives in the other app".
 *
 * These replace the `/console/...` placeholders the modules carried before the
 * console existed. The paths below are the console's real routes — see
 * `apps/gunaso-admin/docs/AI.md` → "The four crossings". Each has a link back.
 *
 * Plain data with no `@peppermint/ui` import, so a Server Component may read it.
 */

/**
 * Falls back to the local dev port so the crossings are not dead before anyone
 * sets the variable — a link that fails in development teaches the operator the
 * crossing exists, where a silently absent one teaches nothing.
 */
export const ADMIN_CONSOLE_URL =
  process.env.NEXT_PUBLIC_ADMIN_CONSOLE_URL ?? "http://localhost:3201";

/**
 * A quarantined file's review screen.
 *
 * The crossing from an attachment that is "awaiting inspection": nothing in this
 * app can clear it, because no scanner is configured and only an administrator's
 * recorded verdict releases the hold.
 */
export function adminConsoleFileUrl(attachmentId: string): string {
  return `${ADMIN_CONSOLE_URL}/vault/${attachmentId}`;
}

/**
 * A complaint's authority screen — reveal, correct, withdraw.
 *
 * The crossing from a confidential identity that is redacted on this screen. It
 * is redacted for the administrator too; revealing is a recorded disclosure
 * taken over there, never a permission this app can be given.
 */
export function adminConsoleComplaintUrl(complaintId: string): string {
  return `${ADMIN_CONSOLE_URL}/oversight/${complaintId}`;
}

/**
 * A government body's directory entry, where its recipients are maintained.
 *
 * The crossing from a handoff whose destination has no primary address. Staff
 * cannot fix the directory; an administrator adds the address, and the staff
 * member then drafts a **new** handoff — correcting the directory does not
 * repair one that already failed, because that message was addressed when it
 * was confirmed.
 */
export function adminConsoleBodyUrl(bodyCode: string): string {
  return `${ADMIN_CONSOLE_URL}/directory/${bodyCode}`;
}

/**
 * The notification wording for a purpose and channel.
 *
 * The crossing from a notification request refused for want of an active
 * template. Accepts either a template id or a `purpose.channel` pair, because
 * four of the seven purposes have no template row at all and those are exactly
 * the ones a refused staff member arrives from.
 */
export function adminConsoleTemplateUrl(purposeOrTemplateId: string): string {
  return `${ADMIN_CONSOLE_URL}/messaging/${purposeOrTemplateId}`;
}
