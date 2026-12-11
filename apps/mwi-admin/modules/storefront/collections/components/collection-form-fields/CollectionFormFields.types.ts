export interface CollectionFormFieldsProps {
  /** Three titled sections (`/new`), or one flat stack (inside Details). */
  grouped?: boolean;
  /** The saved record is published — a slug change then warns. */
  published?: boolean;
  /** The slug as last saved; the warning compares against it. */
  savedSlug?: string;
}
