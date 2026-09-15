export interface PasswordChangeFieldsProps {
  /**
   * Django's validator messages for `new_password`, rendered **verbatim**.
   *
   * `authenticate` §9: the rules are *"Django's configured validators (min
   * length 12, common-password, numeric, similarity); the precise message text
   * is returned in `error.details.new_password` rather than enumerated here."*
   *
   * So there is no client-side strength rule — one would reject credentials the
   * server accepts — and these are the server's own words. A list, because a
   * password can fail several validators at once.
   */
  strengthErrors?: string[];

  /** The one refusal sentence, when the failure was not field-level. */
  refusal?: string;

  /** Overrides the submit label on the forced-change screen. */
  submitLabel?: string;
}
