export interface CopyableIdProps {
  /** The full identifier — always the copied value, even when the label is truncated. */
  value: string;
  /** Characters shown before the ellipsis. Defaults to 8. */
  truncate?: number;
}
