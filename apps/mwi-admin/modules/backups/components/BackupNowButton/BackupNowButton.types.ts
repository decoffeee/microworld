export interface BackupNowButtonProps {
  /** `BackupsActivity.canStart` — false while the newest run is open (unless stale). */
  canStart: boolean;
}
