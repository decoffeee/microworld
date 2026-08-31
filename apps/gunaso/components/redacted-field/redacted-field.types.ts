import type { ReactNode } from "react";

export interface RedactedFieldProps {
  label: string;
  /**
   * The value, or `null` when the API redacted it.
   *
   * A redacted read returns `null` — there is no ciphertext, no masked string,
   * and nothing to un-mask client-side. If you are reaching for a `•••••`
   * placeholder you are inventing data the server refused to send.
   */
  value: string | null | undefined;
  /** True when the API redacted this because the identity is confidential. */
  isRedacted: boolean;
  /** Rendered when the value is genuinely empty rather than redacted. */
  emptyLabel?: string;
  /** e.g. a phone number in monospace. */
  render?: (value: string) => ReactNode;
}
