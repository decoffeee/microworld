/**
 * The two server refusals, mirrored client-side (`content.md` → Markdown bodies).
 *
 * The server checks the raw text — **code spans and fences included** — after
 * field validation passes, and answers with one of two fixed sentences. Checking
 * the same rule here lets the form say it inline, before a round trip; the
 * server stays the authority.
 */

export const MARKDOWN_HTML_REFUSAL = "HTML tags are not allowed; use Markdown.";

/** `<` + a letter-led name + whitespace, `/` or `>`; comments, doctypes, CDATA, `<?`. */
const HTML_TAG = /<[A-Za-z][A-Za-z0-9-]*[\s/>]|<!--|<!doctype|<!\[CDATA\[|<\?/i;

/** `[text](scheme:…)` / `![alt](scheme:…)` — the link target's scheme, if any. */
const LINK_TARGET = /\]\(\s*<?\s*([A-Za-z][A-Za-z0-9+.-]*):/g;

const ALLOWED_SCHEMES = new Set(["http", "https", "mailto", "tel"]);

/** The server's sentence for the first problem found, or `null`. */
export function markdownProblem(value: string): string | null {
  if (HTML_TAG.test(value)) return MARKDOWN_HTML_REFUSAL;

  for (const match of value.matchAll(LINK_TARGET)) {
    const scheme = (match[1] ?? "").toLowerCase();
    if (!ALLOWED_SCHEMES.has(scheme)) {
      return `Links may use http, https, mailto or tel, or a relative path; not ${scheme}:.`;
    }
  }
  return null;
}
