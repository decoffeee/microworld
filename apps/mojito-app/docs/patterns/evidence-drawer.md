# Pattern — Evidence drawer

The mechanism that makes "every number links to its evidence" real. Clicking
any `Figure` opens the drawer over the current screen; closing it returns you
exactly where you were. If it navigated away, users would stop clicking after
three times, and the product's central habit would die.

## Rendering

- Mantine `Drawer` from `@peppermint/ui`, `position="right"`, `size="md"`,
  `transitionProps={{ duration: <--bit-motion-panel> }}`. Opens **over** main;
  main does not reflow or lose scroll.
- Tabs: **Items** · **How this was computed** · **Ledger for this window** ·
  **What would change this**.
- Nested: a figure inside the drawer opens a nested view in the same drawer,
  breadcrumbed. Never a second drawer or a modal.
- `Esc` closes and returns focus to the figure that opened it
  (`STANDARDS.md` focus rules).
- Content padding lives on a `Stack` / `Box` inside; the theme zeroes overlay
  body padding.

## States

Loading: skeleton rows. Failed: one sentence and **Try again**, inline. Empty
items (a figure whose evidence set is zero): states why, with the ledger tab
one click away — never a blank list.

## Rules

- Every `Figure` in the product opens this. No exceptions, including figures in
  the drawer itself.
- Below `lg` the drawer overlays main; it never pushes main narrower.
- The drawer's width persists per user when resizing is built; until then it is
  `size="md"`.
