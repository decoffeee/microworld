/**
 * Array-form React Query keys for the documents domain, matching `workKeys`
 * and `profileKeys`. Hierarchical so a parent key invalidates its children.
 *
 * Organization-scoped collections carry the organization id in the key, because
 * every list endpoint here is scoped by `?organization_id` and switching
 * organization must not serve another one's cache.
 */

import type {
  DocumentListParams,
  RetentionPolicyListParams,
  ScanFindingListParams,
} from "./types";

export const documentKeys = {
  all: ["documents"] as const,

  documents: () => [...documentKeys.all, "document"] as const,
  documentList: (params: DocumentListParams) =>
    [...documentKeys.documents(), "list", params] as const,
  document: (documentId: string) =>
    [...documentKeys.documents(), "detail", documentId] as const,
  versions: (documentId: string) =>
    [...documentKeys.document(documentId), "versions"] as const,
  accessEvents: (documentId: string) =>
    [...documentKeys.document(documentId), "access-events"] as const,
  holds: (documentId: string, openOnly?: boolean) =>
    [...documentKeys.document(documentId), "holds", openOnly ?? false] as const,

  /**
   * Parent of every parameterised policy list. Mutations invalidate this rather
   * than one `retentionPolicyList(params)`, or a newly created schedule stays
   * missing from every other page and `include_inactive` variant.
   */
  retentionPolicies: () => [...documentKeys.all, "retention-policies"] as const,
  retentionPolicyList: (params: RetentionPolicyListParams) =>
    [...documentKeys.retentionPolicies(), "list", params] as const,
  disposalCandidates: (organizationId: string) =>
    [...documentKeys.all, "disposal-candidates", organizationId] as const,
  scanFindings: (params: ScanFindingListParams) =>
    [...documentKeys.all, "scan-findings", params] as const,
};
