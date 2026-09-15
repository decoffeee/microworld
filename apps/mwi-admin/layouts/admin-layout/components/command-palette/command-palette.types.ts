export interface CommandPaletteProps {
  /**
   * Nothing.
   *
   * The palette reads its own query state and navigates on its own. It is
   * mounted once by `LayoutAdmin`, which also wires the shell's `search`
   * button to `spotlight.open()` — the button being the only *discoverable*
   * way in, since `Spotlight` registers Cmd/Ctrl-K itself and a shortcut
   * nobody was told about opens nothing. A parent has nothing useful to pass.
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
