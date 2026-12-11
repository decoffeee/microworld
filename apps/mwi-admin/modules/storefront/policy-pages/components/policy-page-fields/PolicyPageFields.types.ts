import type { SetFieldError } from "../../policy-pages.types";

export interface PolicyPageFieldsProps {
  /** The page is live — a changed slug then warns inline. */
  published?: boolean;
  /** The slug as last saved; the warning compares against it. */
  savedSlug?: string;
  /**
   * Called with a function that places a server error on a field. The editor
   * keeps it in a ref and calls it from `finalSubmitFn`, which runs outside the
   * form's context.
   */
  registerSetFieldError: (setFieldError: SetFieldError) => void;
}
