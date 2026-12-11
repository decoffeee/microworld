import type { RefObject } from "react";

import type { BlogFormHandle } from "../../blog.types";

export interface BlogFormFieldsProps {
  /**
   * Filled with the form once mounted, so the editor's `finalSubmitFn` — which
   * runs outside the form's context — can put a server message on a field.
   */
  formRef: RefObject<BlogFormHandle | null>;
  /** The post is live; a changed slug then warns. Edit only. */
  published?: boolean;
  /** The slug as last saved. Edit only. */
  savedSlug?: string;
}
