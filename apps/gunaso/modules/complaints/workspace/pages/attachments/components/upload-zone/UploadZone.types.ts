export interface UploadZoneProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
  /** `true` once quota is spent — the picker still renders but explains why. */
  isOverBudget: boolean;
}
