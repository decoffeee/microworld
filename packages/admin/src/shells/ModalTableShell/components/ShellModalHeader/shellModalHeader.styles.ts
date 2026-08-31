import type { CSSProperties } from "react";

export const SHELL_MODAL_HEADER = {
  paddingX: 16,
  paddingY: 8,
} as const;

// Tokens, not raw values: a literal `white` here stays white in dark mode,
// leaving the close button glowing against a dark header.
export const shellModalHeaderActionStyle: CSSProperties = {
  border: "1px solid var(--mantine-color-default-border)",
  background: "var(--mantine-color-body)",
};
