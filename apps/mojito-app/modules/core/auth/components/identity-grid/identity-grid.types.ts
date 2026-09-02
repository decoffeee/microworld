import type { ReactNode } from "react";

export interface IdentityTileProps {
  /** The cell's ground — a colour, or the dot-grid paper string. */
  bg: string;
  /**
   * Corner rounding.
   *
   * `lg` for the tiles that read as objects — the same radius the Brief's story
   * spines and stat tiles carry — and `md` for the one that holds a stack of its
   * own, because a rounded frame around smaller rounded shapes reads as two
   * competing radii rather than one.
   *
   * Narrowed to the two the grid uses rather than `MantineRadius`, because the
   * value is interpolated into `var(--mantine-radius-*)` — a number would
   * compile to a variable that does not exist and silently square the corners.
   *
   * @default "lg"
   */
  radius?: "md" | "lg";
  /** Omitted for the one tile whose ground is the whole specimen. */
  children?: ReactNode;
}
