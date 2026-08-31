export interface EvidenceModalProps {
  workId: string;
  /** The case's organization — scopes the file picker for cited documents. */
  organizationId?: string | null;
  opened: boolean;
  onClose: () => void;
}

// Form-value type satisfies the FormWrapper Record<string, unknown> contract.
export interface EvidenceFormValues extends Record<string, unknown> {
  evidence_type: string;
  title: string;
  text_payload: string;
  external_reference: string;
  /** Required for `document_reference` / `image_reference`. */
  document_id: string;
  purpose: string;
}
