export interface AttachDocumentModalProps {
  workId: string;
  /** The case's organization — documents are scoped to it and must match. */
  organizationId: string | null;
  opened: boolean;
  onClose: () => void;
}
