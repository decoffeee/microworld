export interface CommandPaletteProps {
  /**
   * Nothing.
   *
   * The palette reads its own query state and navigates on its own. It is
   * mounted once by `LayoutAdmin` and opened from anywhere by
   * `spotlight.open()` or the keyboard shortcut — a parent has nothing useful
   * to pass it.
   */
  _?: never;
}

/** One result row, flattened from three differently-shaped searches. */
export interface CommandHit {
  id: string;
  /** What the operator typed towards — a product name, an order number, a person. */
  label: string;
  /** The second line: enough to tell two similar hits apart. */
  detail: string;
  href: string;
}
