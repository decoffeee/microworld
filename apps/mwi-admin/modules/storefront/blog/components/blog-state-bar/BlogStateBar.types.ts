import type { BlogAdmin } from "../../blog.types";

export interface BlogStateBarProps {
  post: BlogAdmin;
  /** Publish or unpublish is in flight. */
  pending: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onDelete: () => void;
}
