import type { MediaField, MediaMap } from "../../company.types";

export interface ProfileFieldsProps {
  media: MediaMap;
  /** The cache key for every preview — a replaced image keeps its path. */
  updatedAt: string;
  pendingFiles: Partial<Record<MediaField, File>>;
  onPick: (field: MediaField, file: File | null) => void;
  /** Per-field image messages from `VALIDATION_ERROR`'s `details`. */
  mediaErrors: Partial<Record<MediaField, string>>;
  disabled?: boolean;
}
