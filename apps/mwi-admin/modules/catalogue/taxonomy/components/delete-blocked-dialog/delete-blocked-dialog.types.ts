export interface DeleteBlockedInput {
  /** The noun, for the dialogue's first sentence. */
  resource: string;
  /** The row's own name, so the operator knows which one was refused. */
  name: string;
  /** What still references it — from `IN_USE_BLOCKERS`, keyed by the 409's code. */
  blocker: string;
}
