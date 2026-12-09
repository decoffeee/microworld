"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Box, VisuallyHidden } from "@peppermint/ui";

import { PolicyPageEditor } from "../../components/policy-page-editor";

/**
 * `/storefront/pages/new` — title, address and body; `POST` creates a **draft**.
 * Publishing is a separate act on the saved page.
 */
export function ModulePolicyPageNew() {
  return (
    <ModuleErrorBoundary moduleName="New policy page">
      <VisuallyHidden component="h1">New policy page</VisuallyHidden>
      {/* FormShell's fixed header / scrolling body / fixed footer needs a
          bounded flex column (`FormShell.md`). */}
      <Box
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <PolicyPageEditor />
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModulePolicyPageNew;
