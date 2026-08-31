import type { DocumentDetail } from "@/lib/documents";

export interface VersionHistoryProps {
  documentId: string;
  title: string;
  /**
   * Required, not optional. A withdrawn or disposed document's versions stay
   * `released` + `clean` + unpurged, so `is_retrievable` is still `true` — and
   * judging a version without the document's lifecycle state offers a download
   * the server answers 409 to.
   */
  documentStatus: DocumentDetail["document_status"];
}

export interface AccessTrailProps {
  documentId: string;
}

export interface RetentionCardProps {
  document: DocumentDetail;
  organizationId: string | null;
}

export interface HoldsPanelProps {
  documentId: string;
  organizationId: string | null;
}

export interface DocumentActionsProps {
  document: DocumentDetail;
  organizationId: string | null;
}
