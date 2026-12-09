import type { FilterState, SortState } from "@peppermint/admin";

import type { FaqAdmin, FaqCreate, FaqFormValues } from "./faq.types";

/**
 * Is the table showing anything other than the whole list in server order?
 *
 * A search, a sort, or any active filter (the Published / Drafts tabs are
 * filters) hides or reorders rows, and a ↑/↓ swap is only meaningful against
 * the full list.
 */
export function isViewNarrowed(view: {
  search: string;
  sort: readonly SortState[];
  filters: FilterState;
}): boolean {
  const filtered = Object.values(view.filters).some(
    (value) => value !== undefined && value !== null && value !== "",
  );
  return view.search.trim() !== "" || view.sort.length > 0 || filtered;
}

/**
 * The distinct, non-empty topics in the list, in alphabetical order.
 *
 * Case is **kept**: the storefront groups case-sensitively, so “Delivery” and
 * “delivery” are two real topics and both are offered.
 */
export function distinctTopics(rows: readonly FaqAdmin[]): string[] {
  const topics = new Set<string>();
  for (const row of rows) {
    if (row.topic) topics.add(row.topic);
  }
  return [...topics].sort((a, b) => a.localeCompare(b));
}

/** The form's values as the write payload. `position` is never sent. */
export function toFaqPayload(values: FaqFormValues): FaqCreate {
  return {
    question: values.question,
    answer: values.answer,
    // `""` clears a topic; `null` would be a 400.
    topic: values.topic,
    is_published: values.is_published,
  };
}
