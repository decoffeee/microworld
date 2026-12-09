/**
 * FAQ — the shapes (`api-contracts/content.md` → Models, Write payloads).
 *
 * The row is a plain interface (the shells constrain `T extends object`); only
 * the form's values type extends `Record<string, unknown>`, because
 * `FormWrapper` does.
 */

/** One FAQ item as the staff API returns it. */
export interface FaqAdmin {
  id: string;
  question: string;
  /** Markdown, page-body rules (no HTML). */
  answer: string;
  /** Free text, `""` = ungrouped. Grouped case-sensitively on the storefront. */
  topic: string;
  /** 0–1,000,000; not unique — ties go by `created_at`, oldest first. */
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

/** `POST /content/admin/faq/`. `position` omitted = last. */
export interface FaqCreate {
  question: string;
  answer: string;
  topic?: string;
  position?: number;
  is_published?: boolean;
}

/** `PATCH /content/admin/faq/<id>/`. `null` is refused on every field. */
export type FaqUpdate = Partial<FaqCreate>;

/** What the modal form edits. `position` is never in it — reorder is ↑/↓. */
export interface FaqFormValues extends Record<string, unknown> {
  question: string;
  answer: string;
  topic: string;
  is_published: boolean;
}

/** The whole list (all pages merged) and the server's own count. */
export interface FaqListResult {
  rows: FaqAdmin[];
  total: number;
}

export type FaqState = "draft" | "published";

/** A server refusal narrowed to the form's own fields. */
export type FaqFieldErrors = Partial<
  Record<"question" | "answer" | "topic", string>
>;
