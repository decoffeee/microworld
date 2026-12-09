import type { PageAdmin } from "../../policy-pages.types";

export interface PolicyPageEditorProps {
  /** Omitted on `/new`; the saved record on `/[id]`. */
  page?: PageAdmin;
}
