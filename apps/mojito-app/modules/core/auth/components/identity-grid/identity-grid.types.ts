import type { ReactNode } from "react";

export interface IdentityTileProps {
  /** The cell's ground. `"transparent"` for a tile that is only a container. */
  bg: string;
  /**
   * Corner rounding.
   *
   * `xl` for the tiles that read as objects, `md` for the two that hold a grid
   * of their own — a heavily rounded frame around smaller rounded shapes reads
   * as two competing radii rather than one.
   *
   * Narrowed to the two the grid uses rather than `MantineRadius`, because the
   * value is interpolated into `var(--mantine-radius-*)` — a number would
   * compile to a variable that does not exist and silently square the corners.
   *
   * @default "xl"
   */
  radius?: "md" | "xl";
  children: ReactNode;
}
