export interface SummaryEditorValues extends Record<string, unknown> {
  summary: string;
  reason: string;
}

export interface SummaryEditorProps {
  opened: boolean;
  /** The summary as it stands before this edit — the form's `initial`. */
  currentSummary: string;
  onClose: () => void;
  onSubmit: (values: SummaryEditorValues) => Promise<void>;
}
