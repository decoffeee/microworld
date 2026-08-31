"use client";

import { useQuery } from "@tanstack/react-query";
import { createQueryKeys } from "@peppermint/admin";
import { useDebouncedValue } from "@peppermint/ui";

import { searchComplaints } from "./search.api";
import { SEARCH_DEBOUNCE_MS } from "./search.constants";
import type { SearchResponse } from "./search.types";

/**
 * Query keys and the one read behind the page.
 *
 * Array-form keys from the framework factory — see `usage-doc/admin/primitives.md`.
 * `searchKeys.list({ q })` gives every query its own cache entry, so retyping a
 * string already searched this session is instant rather than a re-fetch.
 */
export const searchKeys = createQueryKeys("search");

/**
 * The search read, debounced rather than submit-gated.
 *
 * **Why debounced, not an explicit "Search" button.** The whole point of this
 * screen is a one-box lookup against two short fields — a public ID the
 * operator is reading off a slip of paper, or a few words of a title. Both are
 * short enough that a submit button would be one more click standing between
 * "type it" and "see it", for a query cheap enough that firing it a few times
 * per lookup costs nothing. A debounce also means there is never a stale
 * "press Enter to see results" state to design for.
 *
 * `enabled: false` while the trimmed query is empty — a blank query is not
 * "zero results", it is "nothing asked yet", and the fixture would happily
 * return `[]` either way. `useQuery` still reports `isPending: true` while
 * disabled, which is why the caller reads `trimmedQuery` off this hook rather
 * than inferring the before-query state from the query's own status.
 */
export function useComplaintSearch(rawQuery: string) {
  const [debounced] = useDebouncedValue(rawQuery, SEARCH_DEBOUNCE_MS);
  const trimmedQuery = debounced.trim();

  const query = useQuery<SearchResponse>({
    queryKey: searchKeys.list({ q: trimmedQuery }),
    queryFn: () => searchComplaints(trimmedQuery),
    enabled: trimmedQuery.length > 0,
  });

  return { ...query, trimmedQuery };
}
