export interface SlugFieldProps {
  /** The form field holding the name the slug is derived from. */
  sourceField: string;
  /** The slug field itself. */
  name?: string;
  disabled?: boolean;
}
