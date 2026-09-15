import type { MediaField } from "../../company.types";

export interface MediaSlotProps {
  field: MediaField;
  label: string;
  description: string;
  /**
   * The ground the preview sits on — the background this image is *for*.
   *
   * Not decoration: the two logo fields are named the opposite of how they
   * read, so previewing the dark-background logo on ink is what lets the
   * operator check the choice by looking instead of by trusting a label.
   */
  preview: "ink" | "paper";
  maxBytes: number;
  /** The current image's path from the `media` map, or `null` when unset. */
  path: string | null;
  /** The profile's `updated_at` — the cache key, because the path never changes. */
  updatedAt: string;
  /** The file chosen but not yet saved, if any. */
  pending?: File;
  onPick: (field: MediaField, file: File | null) => void;
  /** A per-field message from `VALIDATION_ERROR`'s `details`. */
  error?: string;
  disabled?: boolean;
}
