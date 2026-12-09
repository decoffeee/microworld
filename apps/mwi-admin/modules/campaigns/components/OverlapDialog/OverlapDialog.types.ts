export interface OverlapDialogInput {
  /** `details.overlaps` — the server's own sentences, printed whole. */
  sentences: string[];
  /** What was refused: "publish", "add this deal", "move the dates". */
  attempt: string;
}
