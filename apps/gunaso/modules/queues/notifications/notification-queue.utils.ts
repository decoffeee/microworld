/**
 * Address masking and relative-time formatting for the notification queue.
 *
 * Neither of these is decoration. See the module doc comment in
 * `notification-queue.tsx` for the behavioural rules both are load-bearing
 * for.
 */

/**
 * Masks an email address, keeping the domain in full.
 *
 * The domain is the one part of the address worth showing whole: a delivery
 * failure is usually a domain problem — a typo (`gmial.com`), a mailbox
 * that's full, a domain that blocks this office's sending IP — and none of
 * that is diagnosable from a fully redacted address. The local part is
 * reduced to its first character because that is enough to tell two rows
 * with the same domain apart without disclosing who the message was for.
 * Seeing the real address is a separate, deliberate administrator action —
 * this function is never given the chance to reverse itself.
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) {
    // Malformed input. Do not fabricate a domain-shaped mask around a value
    // that was never a valid address — that would be a second, worse lie.
    return email;
  }
  return `${local[0]}***@${domain}`;
}

/**
 * Masks a phone number, keeping the leading digit and the last four.
 *
 * The last four digits are what a staff member reads back to a complainant to
 * confirm they have the right record on a call — the same reason a bank or a
 * courier masks a phone number this way rather than any other. The leading
 * digit keeps the carrier/number-range visible, which is the phone
 * equivalent of the domain: it is where a "this isn't a real number" problem
 * shows up first.
 */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 5) {
    // Too short to mask meaningfully without exposing everything or nothing
    // useful — render it verbatim rather than inventing structure it doesn't
    // have.
    return phone;
  }
  const first = digits[0];
  const last4 = digits.slice(-4);
  return `${first}*******${last4}`;
}

/** Dispatches to the right masker for the channel. */
export function maskContact(channel: "email" | "sms", value: string): string {
  return channel === "email" ? maskEmail(value) : maskPhone(value);
}

/**
 * Formats an ISO instant as a short relative label — "12 min ago", "2 hours
 * ago", "yesterday" — for the When column.
 *
 * This is a live queue an operator is watching during a shift, not an
 * archival record; "12 min ago" is the fact that matters, not the wall-clock
 * timestamp. Deliberately coarse (no seconds, no exact minute past an hour)
 * because false precision on a queue that reorders itself every few minutes
 * would be a number nobody could act on differently.
 */
export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffMs = Math.max(0, now - then);
  const minutes = Math.round(diffMs / 60_000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;

  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;

  const weeks = Math.round(days / 7);
  return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
}
