"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { useQueryClient } from "@tanstack/react-query";
import { Box, VisuallyHidden, notifications } from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";

import {
  WatchFailure,
  WatchFormFields,
  WatchLoading,
  WatchNotFound,
} from "../../components";
import { updateWatch } from "../../watches.api";
import { useWatch, watchKeys } from "../../watches.hooks";
import { watchFormSchema } from "../../watches.schema";
import type { WatchFormValues } from "../../watches.types";
import { editImpact, isNotFound, toWatchFormValues } from "../../watches.utils";

/**
 * Edit a watch.
 *
 * **The question:** is the query still right — and what will changing it affect?
 *
 * The second half of that question is the one nothing in the incumbent answers.
 * A saved search there can be rewritten with no indication that four reports and
 * a mailing list are built on it, and the damage shows up a month later as
 * numbers that stopped meaning what they meant. So the header carries the impact
 * line: what this watch feeds, and that the change applies from the next
 * collection while the history already collected is kept.
 *
 * An archived watch redirects to the view page. Editing one would be editing
 * something that is not collecting, and the view page disables Edit with the
 * reason — so the redirect lands the operator where the explanation is.
 */
export function ModuleWatchEdit() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const watch = useWatch(id);

  const archived = watch.data?.status === "archived";

  useEffect(() => {
    if (archived) router.replace(`/watches/${id}`);
  }, [archived, id, router]);

  if (watch.isPending) return <WatchLoading />;

  if (watch.isError) {
    return isNotFound(watch.error) ? (
      <WatchNotFound />
    ) : (
      <WatchFailure
        message={getApiErrorMessage(watch.error)}
        onRetry={() => void watch.refetch()}
      />
    );
  }

  // The redirect above is in flight; rendering the form for one frame would let
  // an operator start typing into a watch they are about to be moved off.
  if (archived) return <WatchLoading />;

  const detail = watch.data;

  return (
    <ModuleErrorBoundary moduleName="watches" resetKeys={[id]}>
      {/* `FormShell` sets its title as a `Text`, not a heading. */}
      <VisuallyHidden component="h1">{`Edit · ${detail.name}`}</VisuallyHidden>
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
          // `initial` is read once at mount, so the form is remounted by id — a
          // second watch opened from the first must not inherit its values.
          key={detail.id}
          initial={toWatchFormValues(detail)}
          validation={[watchFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              await updateWatch(detail.id, values);
              await queryClient.invalidateQueries({ queryKey: watchKeys.all });
              notifications.show({
                color: "green",
                title: "Saved",
                message: "The change applies from the next collection.",
              });
              router.push(`/watches/${detail.id}`);
              return { ok: true };
            } catch (error) {
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
        >
          <FormShell
            description="Changes apply from the next collection. Nothing already collected moves."
            headerHint={editImpact(detail.usage)}
            submitLabel="Save changes"
            title={`Edit · ${detail.name}`}
            onBack={() => router.push(`/watches/${detail.id}`)}
            onCancel={() => router.push(`/watches/${detail.id}`)}
          >
            <WatchFormFields knownEntities={detail.entities} />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModuleWatchEdit;
