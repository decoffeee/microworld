"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@peppermint/ui";

import {
  documentKeys,
  getDocumentsErrorUiState,
  listDocuments,
  type Classification,
  type DocumentListParams,
} from "@/lib/documents";
import { useOrgContext } from "@/lib/orgContext";
import type { DocumentFilters, DocumentsState } from "./Documents.types";

const PAGE_SIZE = 20;

const EMPTY: DocumentFilters = {
  q: "",
  classification: "",
  includeWithdrawn: false,
};

function fromParams(
  params: URLSearchParams,
): DocumentFilters & { page: number } {
  const page = Number(params.get("page") ?? "1");
  return {
    q: params.get("q") ?? "",
    classification: (params.get("classification") ?? "") as Classification | "",
    includeWithdrawn: params.get("withdrawn") === "true",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

function toParams(filters: DocumentFilters, page: number): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.classification)
    params.set("classification", filters.classification);
  if (filters.includeWithdrawn) params.set("withdrawn", "true");
  if (page > 1) params.set("page", String(page));
  return params;
}

/**
 * The document list.
 *
 * Filters live in the URL for the same reason the directory's do — a records
 * search is worth sharing and returning to.
 *
 * One backend behaviour shapes the request: a non-blank `q` **takes over**, and
 * `classification` and `include_withdrawn` are ignored while searching. The
 * toolbar says so rather than leaving a user to wonder why their filter
 * stopped applying.
 */
export function useDocuments(): DocumentsState {
  const router = useRouter();
  const searchParams = useSearchParams();
  const org = useOrgContext();
  const organizationId = org.organizationId;

  const { page, ...filters } = useMemo(
    () => fromParams(new URLSearchParams(searchParams?.toString() ?? "")),
    [searchParams],
  );

  const params = useMemo<DocumentListParams | null>(() => {
    if (!organizationId) return null;
    const next: DocumentListParams = {
      organization_id: organizationId,
      page,
      page_size: PAGE_SIZE,
    };
    if (filters.q.trim()) next.q = filters.q.trim();
    if (filters.classification) next.classification = filters.classification;
    if (filters.includeWithdrawn) next.include_withdrawn = true;
    return next;
  }, [organizationId, filters, page]);

  const query = useQuery({
    queryKey: documentKeys.documentList(
      params ?? { organization_id: "", page: 1 },
    ),
    queryFn: () => listDocuments(params as NonNullable<typeof params>),
    enabled: Boolean(params) && !org.needsSelection,
    retry: false,
  });

  const push = useCallback(
    (next: DocumentFilters, nextPage: number) => {
      const qs = toParams(next, nextPage).toString();
      router.replace(qs ? `/documents?${qs}` : "/documents", { scroll: false });
    },
    [router],
  );

  const setFilters = useCallback(
    (patch: Partial<DocumentFilters>) => push({ ...filters, ...patch }, 1),
    [filters, push],
  );

  const hasFilters =
    Boolean(filters.q.trim()) ||
    Boolean(filters.classification) ||
    filters.includeWithdrawn;
  const total = query.data?.total ?? 0;

  return {
    filters,
    page,
    results: query.data ?? null,
    organizationId,
    isLoading: org.isLoading || query.isLoading,
    isFetching: query.isFetching,
    isDenied:
      query.isError && getDocumentsErrorUiState(query.error) === "permission",
    isError:
      query.isError && getDocumentsErrorUiState(query.error) !== "permission",
    needsOrganization: org.needsSelection,
    isNoResults: Boolean(query.data) && total === 0 && hasFilters,
    isEmpty: Boolean(query.data) && total === 0 && !hasFilters,
    setFilters,
    clearFilters: () => push(EMPTY, 1),
    setPage: (nextPage: number) => push(filters, nextPage),
    refetch: () => void query.refetch(),
  };
}

export { PAGE_SIZE as DOCUMENTS_PAGE_SIZE };
