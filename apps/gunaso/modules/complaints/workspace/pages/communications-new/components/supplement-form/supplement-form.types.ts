export interface SupplementFormProps {
  complaintId: string;
  /** Called after a successful record, so the page can route back to the tab. */
  onRecorded: () => void;
  /** Called from the Cancel button — a plain navigation, no confirm needed (nothing was saved). */
  onCancel: () => void;
}
