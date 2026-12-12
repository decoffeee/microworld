export interface MarkdownEditorProps {
  /** The `FormWrapper` field holding the Markdown text. */
  name: string;
  /** The editor's accessible name. Not drawn — the surface speaks for itself. */
  label: string;
  /** Server limit on the stored Markdown, shown as a counter. */
  maxLength: number;
  disabled?: boolean;
}
