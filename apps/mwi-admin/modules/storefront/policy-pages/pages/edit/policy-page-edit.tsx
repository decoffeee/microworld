"use client";

import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Box, VisuallyHidden } from "@peppermint/ui";

import { PolicyPageEditor } from "../../components/policy-page-editor";
import {
  PolicyPageFailure,
  PolicyPageLoading,
  PolicyPageNotFound,
} from "../../components/policy-page-states";
import { policyPagesErrorCode } from "../../policy-pages.constants";
import { usePolicyPage } from "../../policy-pages.hooks";
import { editorKey } from "../../policy-pages.utils";

/**
 * `/storefront/pages/[id]` — the same editor as `/new`, over the saved record.
 *
 * `key={editorKey(page)}` is load-bearing: `initial` is read once at mount, so
 * the form remounts from the **server's** copy after a save (dirty state is
 * compared against the response, not what was typed) and for a second page —
 * but not when only the state flips, so a header Publish keeps unsaved edits.
 */
export function ModulePolicyPageEdit() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data: page, isLoading, isError, error, refetch } = usePolicyPage(id);

  if (isLoading) return <PolicyPageLoading />;
  if (isError) {
    return policyPagesErrorCode(error) === "NOT_FOUND" ? (
      <PolicyPageNotFound />
    ) : (
      <PolicyPageFailure onRetry={() => refetch()} />
    );
  }
  if (!page) return <PolicyPageNotFound />;

  return (
    <ModuleErrorBoundary moduleName="Policy page" resetKeys={[id]}>
      <VisuallyHidden component="h1">{page.title}</VisuallyHidden>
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
        <PolicyPageEditor key={editorKey(page)} page={page} />
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModulePolicyPageEdit;
