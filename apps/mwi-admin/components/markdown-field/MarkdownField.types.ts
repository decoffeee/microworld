export interface MarkdownFieldProps {
  /** The `FormWrapper` field holding the Markdown text. */
  name: string;
  label: string;
  /** Server limit, shown as a counter and enforced by `maxLength`. */
  maxLength: number;
  description?: string;
  required?: boolean;
  /** Rows the Write tab opens with. */
  minRows?: number;
  disabled?: boolean;
}

export interface MarkdownPreviewProps {
  /** CommonMark/GFM, as the content API stores it. */
  children: string;
}
