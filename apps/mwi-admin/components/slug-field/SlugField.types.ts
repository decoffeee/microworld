export interface SlugFieldProps {
  /** The form field holding the name the slug is derived from. */
  sourceField: string;
  /** The slug field itself. Default `slug`. */
  name?: string;
  label?: string;
  /** Helper under the input. Defaults to `SLUG_HINT`. */
  description?: string;
  /** e.g. `/featured/` — shown before the slug so the operator sees the address. */
  prefix?: string;
  maxLength?: number;
  /** Placeholder when there is nothing to derive yet. */
  placeholder?: string;
  /**
   * The record is live on the storefront. Changing the slug then breaks every
   * link already shared — there is no redirect — so the field says so the moment
   * it differs from `savedValue`.
   */
  published?: boolean;
  /** The slug as last saved; the warning compares against it. */
  savedValue?: string;
  disabled?: boolean;
}
