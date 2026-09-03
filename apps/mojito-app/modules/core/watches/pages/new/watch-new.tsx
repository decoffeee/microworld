"use client";

import { useRouter } from "next/navigation";
import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { useQueryClient } from "@tanstack/react-query";
import { Box, VisuallyHidden, notifications } from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";

import { WatchFormFields } from "../../components";
import { createWatch } from "../../watches.api";
import { EMPTY_WATCH_FORM } from "../../watches.constants";
import { watchKeys } from "../../watches.hooks";
import { watchFormSchema } from "../../watches.schema";
import type { WatchFormValues } from "../../watches.types";

/**
 * New watch.
 *
 * **The question:** what should the collector run on?
 *
 * One page, three sections and a check — see `WatchFormFields` for why it is
 * not a stepper. Saving lands the operator on the watch itself rather than back
 * on the list: the thing they just described is what they want to look at, and
 * the view page is where the acts on it live.
 *
 * The submit calls the API directly rather than going through `useAppMutation`.
 * `finalSubmitFn` already owns the failure path — it shows the red notification
 * and marks the step in error — and a second always-notifying mutation on top
 * of it would report one failure twice. Success and invalidation are this
 * page's, and they are the only two things left to do.
 */
export function ModuleWatchNew() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <ModuleErrorBoundary moduleName="watches">
      {/* `FormShell` sets its title as a `Text`, not a heading, so the page
          would have no `h1` at all without this. */}
      <VisuallyHidden component="h1">New watch</VisuallyHidden>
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
        <FormWrapper<WatchFormValues>
          hasDirtCheck
          initial={EMPTY_WATCH_FORM}
          validation={[watchFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              const created = await createWatch(values);
              await queryClient.invalidateQueries({ queryKey: watchKeys.all });
              notifications.show({
                color: "green",
                title: "Watch created",
                message: "Collection starts on the next run.",
              });
              router.push(`/watches/${created.id}`);
              return { ok: true };
            } catch (error) {
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
        >
          <FormShell
            description="What the collector runs on from the next run."
            submitLabel="Create watch"
            title="New watch"
            onBack={() => router.push("/watches")}
            onCancel={() => router.push("/watches")}
          >
            <WatchFormFields />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModuleWatchNew;
