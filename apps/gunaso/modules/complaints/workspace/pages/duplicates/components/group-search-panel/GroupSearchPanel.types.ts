import type { GroupSearchResult } from "../../duplicates.types";

export interface GroupSearchPanelProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** Fires on submit (Enter, or the search button) — never on keystroke. */
  onSearch: () => void;
  results: GroupSearchResult[] | undefined;
  isFetching: boolean;
  isError: boolean;
  /** Whether a search has been run at least once this session — gates the "no results" copy off the untouched idle state. */
  hasSearched: boolean;
}
