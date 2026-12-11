import type { MediaField, MediaMap } from "../../company.types";

export interface ProfileFieldsProps {
  /** The current images, as root-relative versioned paths. */
  media: MediaMap;
  /** Upload one image — its own `PATCH`, sent at once. */
  onUpload: (field: MediaField, file: File) => void;
  /** Clear one image — its own `PATCH` with `null`. */
  onRemove: (field: MediaField) => void;
  /** The slot whose upload or removal is in flight, if any. */
  pendingField: MediaField | null;
  /** Per-slot messages from the last refused image save. */
  mediaErrors: Partial<Record<MediaField, string>>;
  disabled?: boolean;
}
