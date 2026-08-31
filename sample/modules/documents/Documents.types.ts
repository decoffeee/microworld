import type { Classification, DocumentSummary, Page } from "@/lib/documents";

export interface DocumentFilters {
  q: string;
  classification: Classification | "";
  includeWithdrawn: boolean;
}

export interface DocumentsState {
  filters: DocumentFilters;
  page: number;
  results: Page<DocumentSummary> | null;
  organizationId: string | null;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isDenied: boolean;
  needsOrganization: boolean;
  isNoResults: boolean;
  isEmpty: boolean;
  setFilters: (next: Partial<DocumentFilters>) => void;
  clearFilters: () => void;
  setPage: (page: number) => void;
  refetch: () => void;
}

export interface DocumentToolbarProps {
  filters: DocumentFilters;
  onChange: (next: Partial<DocumentFilters>) => void;
  onClear: () => void;
  isFetching: boolean;
  total: number | null;
}

export interface DocumentTableProps {
  documents: DocumentSummary[];
  onOpen: (documentId: string) => void;
}

export interface UploadModalProps {
  organizationId: string | null;
  opened: boolean;
  onClose: () => void;
}
