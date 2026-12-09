import type { RefObject } from "react";

import type {
  BlogAdmin,
  BlogFormHandle,
  BlogFormValues,
  BlogSubmitResult,
} from "../../blog.types";

export interface BlogEditorProps {
  /** The saved post on `/[id]`; omitted on `/new`. */
  post?: BlogAdmin;
}

export interface UseBlogSubmitOptions {
  /** The saved post being edited, or `undefined` when creating. */
  baseline: BlogAdmin | undefined;
  formRef: RefObject<BlogFormHandle | null>;
  /** Called with the server's copy after an edit saves. */
  onSaved: (saved: BlogAdmin) => void;
}

export type BlogSubmit = (values: BlogFormValues) => Promise<BlogSubmitResult>;
