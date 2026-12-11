"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";

import { BlogEditor } from "../../components/blog-editor";

/**
 * `/storefront/blog/new` — the text fields; `POST` creates a **draft** and the
 * browser moves to `/storefront/blog/<id>`, where the cover and Publish live
 * (both need a saved post).
 */
export function ModuleBlogNew() {
  return (
    <ModuleErrorBoundary moduleName="New blog post">
      <VisuallyHidden component="h1">New blog post</VisuallyHidden>
      <BlogEditor />
    </ModuleErrorBoundary>
  );
}

export default ModuleBlogNew;
