"use client";

import { useRouter } from "next/navigation";

import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Box, notifications } from "@peppermint/ui";

import { ComplaintFormFields } from "../../components";
import { createComplaintDraft } from "../../registry.api";
import { EMPTY_COMPLAINT_FORM } from "../../registry.constants";
import { complaintFormSchema } from "../../registry.schema";
import type { ComplaintFormValues } from "../../registry.types";

/**
 * New complaint — the draft form.
 *
 * **The question:** what was reported, and where did it come from?
 *
 * This page only ever creates a **draft**. Registering is a separate, guarded
 * act on the edit page, and deliberately not reachable here: UC-002 puts a
 * review step between capture and the irreversible mint, and a "save and
 * register" shortcut on this page would collapse the two into one click.
 *
 * Save lands the operator on the edit page for the new draft, which is where
 * review and Register live.
 */
export function ModuleRegistryNew() {
  const router = useRouter();

  return (
    <ModuleErrorBoundary>
      {/* FormShell's fixed-header / scrolling-body / fixed-footer layout only
          happens inside a bounded flex column. AppShell.Main is one, so this
          takes its height with `flex: 1`. */}
      <Box
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <FormWrapper<ComplaintFormValues>
          hasDirtCheck
          initial={EMPTY_COMPLAINT_FORM}
          validation={[complaintFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              const created = await createComplaintDraft(values);
              notifications.show({
                color: "green",
                title: "Draft saved",
                message:
                  "Freely editable, and not yet registered — no public ID has been minted.",
              });
              router.push(`/registry/${created.id}/edit`);
              return { ok: true };
            } catch (error) {
              return {
                ok: false,
                message:
                  error instanceof Error
                    ? error.message
                    : "Could not save the draft.",
              };
            }
          }}
        >
          <FormShell
            description="Verification happened outside this system. This records what was verified."
            headerHint="Only the title, description, channel and identity mode are required."
            submitLabel="Save draft"
            title="New complaint · draft"
            onBack={() => router.push("/registry")}
          >
            <ComplaintFormFields />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}
