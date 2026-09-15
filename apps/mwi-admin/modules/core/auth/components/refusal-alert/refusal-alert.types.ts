export interface RefusalAlertProps {
  /**
   * The one sentence, or `undefined` when there is nothing to say.
   *
   * Optional so callers can render this unconditionally and let it decide —
   * every call site had the same `refusal ? … : null` around it otherwise.
   */
  message?: string;
}
