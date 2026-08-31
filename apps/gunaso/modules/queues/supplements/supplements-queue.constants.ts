import type { SupplementChannel } from "./supplements-queue.types";

/**
 * The vocabulary this page is written in. Kept out of the component so the
 * provenance line reads the same everywhere it is ever rendered.
 */

/** How each intake channel is named in the provenance sentence. Lowercase — it reads mid-sentence ("received … by phone"). */
export const CHANNEL_LABELS: Record<SupplementChannel, string> = {
  phone: "phone",
  walk_in: "walk-in",
  email: "email",
  postal: "post",
};

/** Small-count words for the subtitle, so "Three" reads as prose rather than "3". Falls back to the digit past five — a queue that long has bigger problems than its grammar. */
const COUNT_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five"];

/**
 * "Three transcribed complainant messages an administrator has yet to
 * review." The subject is always the single administrator who will make the
 * call, so the verb never pluralises — only the message count does.
 */
export function supplementsSubtitle(count: number): string {
  const noun = count === 1 ? "message" : "messages";
  const quantity = COUNT_WORDS[count] ?? String(count);
  return `${quantity} transcribed complainant ${noun} an administrator has yet to review.`;
}
