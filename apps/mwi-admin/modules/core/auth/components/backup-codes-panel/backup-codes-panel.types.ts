export interface BackupCodesPanelProps {
  /** The ten codes, exactly as the server returned them. Shown once. */
  codes: string[];
  /** The account they belong to — named in the downloaded file. */
  username: string;
  /** Pressed once "I've saved them" is ticked. */
  onDone: () => void;
  doneLabel?: string;
  /** Said above the codes — e.g. that every other device was signed out. */
  notice?: string;
  pending?: boolean;
}
