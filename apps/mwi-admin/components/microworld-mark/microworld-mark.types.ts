export interface MicroworldMarkProps {
  /**
   * Edge length in pixels. The mark is square and drawn on a 24-unit grid, so
   * every stroke scales with this and nothing is pinned to a device pixel.
   *
   * @default 28
   */
  size?: number;
  /**
   * The accessible name, when the mark is standing in for the product name
   * rather than sitting beside it.
   *
   * Omit it — the default — wherever the word "Microworld" is already on screen
   * next to the mark. The mark is then `aria-hidden`, because announcing the
   * brand twice in a row is one announcement too many.
   *
   * Pass it only where the mark is genuinely alone: the collapsed navbar rail,
   * a favicon-sized slot, an avatar. There the glyph *is* the name, and hiding
   * it leaves nothing behind.
   */
  title?: string;
}
