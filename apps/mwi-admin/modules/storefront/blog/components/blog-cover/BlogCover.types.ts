import type { BlogAdmin } from "../../blog.types";

export interface BlogCoverProps {
  /** The saved post — or `undefined` on `/new`, where there is nothing to attach a file to yet. */
  post: BlogAdmin | undefined;
}
