export interface QrCodeProps {
  /** The payload, encoded verbatim. For MFA this is the `otpauth://` URI. */
  value: string;
  /**
   * Rendered edge length in pixels, including the quiet zone.
   *
   * The drawing is a square lattice scaled to fit, so any size works — but a
   * code scanned from a phone held at arm's length wants **at least ~150px**.
   * @default 168
   */
  size?: number;
  /**
   * The accessible name.
   *
   * Required, and not defaulted: a QR code is opaque to anyone who cannot see
   * it, so the name has to say what scanning it *does* — "Set up two-factor
   * sign-in" — not that it is a QR code. There is always a copyable text
   * alternative beside it.
   */
  title: string;
}
