export interface LegalRefProps {
  /**
   * Where the document lives, or `undefined` while it does not exist.
   *
   * Optional on purpose. The absent case is a real, supported state — see the
   * note on `TERMS_HREF` in `auth.constants.ts` — not a defensive fallback.
   */
  href?: string;
  /** The document's name, shown either way. */
  label: string;
}
