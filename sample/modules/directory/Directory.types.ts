import type { EmployeeProfileDirectory, Page } from "@/lib/profiles";
import type { DirectoryFilters } from "./directory.filters";

export interface DirectoryState {
  filters: DirectoryFilters;
  page: number;
  results: Page<EmployeeProfileDirectory> | null;
  organizationId: string | null;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  /** The actor holds no binding carrying `profiles.employee_profile.search`. */
  isDenied: boolean;
  needsOrganization: boolean;
  /** A search ran and matched nobody — distinct from an empty directory. */
  isNoResults: boolean;
  /** No filters set and still nothing — the directory itself is empty. */
  isEmpty: boolean;
  setFilters: (next: Partial<DirectoryFilters>) => void;
  clearFilters: () => void;
  setPage: (page: number) => void;
  refetch: () => void;
}

export interface DirectoryToolbarProps {
  filters: DirectoryFilters;
  onChange: (next: Partial<DirectoryFilters>) => void;
  onClear: () => void;
  /** Shown next to the search box while a request is in flight. */
  isFetching: boolean;
  total: number | null;
}

export interface DirectoryCardProps {
  person: EmployeeProfileDirectory;
  onOpen: (profileId: string) => void;
}

export interface DirectoryGridProps {
  people: EmployeeProfileDirectory[];
  onOpen: (profileId: string) => void;
}

export interface DirectoryDetailProps {
  profileId: string;
}
