export interface BackupCodesCardProps {
  /** Named in the downloaded file of new codes. */
  username: string;
}

export interface RegenerateModalProps {
  opened: boolean;
  onClose: () => void;
  username: string;
}
