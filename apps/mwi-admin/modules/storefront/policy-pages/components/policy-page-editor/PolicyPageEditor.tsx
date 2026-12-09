"use client";

import { useCallback, useRef } from "react";

import { useRouter } from "next/navigation";

import { FormShell, FormWrapper } from "@peppermint/admin";
import { Box, Stack, Text, notifications } from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";
import { formatBsWithGregorian } from "@/lib/bs";

import * as api from "../../policy-pages.api";
import { confirmSlugChange } from "../../policy-pages.confirm";
import { STOREFRONT_DELAY_NOTE } from "../../policy-pages.constants";
import { policyPageKeys } from "../../policy-pages.keys";
import { policyPageSchema } from "../../policy-pages.schema";
import type {
  PageAdmin,
  PolicyPageFormValues,
  SetFieldError,
} from "../../policy-pages.types";
import {
  EMPTY_POLICY_PAGE_FORM,
  applyPageErrors,
  toFormValues,
  toPageCreate,
  toPageUpdate,
} from "../../policy-pages.utils";
import { PolicyPageFields } from "../policy-page-fields";
import { PolicyPageStatusBar } from "../policy-page-status-bar";
import type { PolicyPageEditorProps } from "./PolicyPageEditor.types";

const LIST_PATH = "/storefront/pages";

/**
 * The one editor, mounted by `/new` and `/[id]` — `FormWrapper` + `FormShell`.
 *
 * - **Save** is the primary act; **Publish / Unpublish** is a separate PATCH in
 *   the header and never touches the form's unsaved edits.
 * - **Save calls the API directly inside `finalSubmitFn`** and returns
 *   `{ ok: false, message }` on failure — `finalSubmitFn` owns that
 *   notification, so no `useAppMutation` wraps it.
 * - A failed save lands `CONTENT_PAGE_SLUG_TAKEN` on the slug field,
 *   `CONTENT_PAGE_BODY_UNSAFE` under the body, and `VALIDATION_ERROR` per field.
 * - Saving a **published** page under a changed slug confirms first — the old
 *   address stops working with no redirect.
 *
 * The call site keys this component (`editorKey`) because `initial` is read
 * once at mount.
 */
export function PolicyPageEditor({ page }: PolicyPageEditorProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setFieldErrorRef = useRef<SetFieldError | null>(null);

  const registerSetFieldError = useCallback((setFieldError: SetFieldError) => {
    setFieldErrorRef.current = setFieldError;
  }, []);

  const failure = (error: unknown) => {
    const setFieldError = setFieldErrorRef.current;
    const placed = setFieldError
      ? applyPageErrors(error, setFieldError)
      : false;
    return {
      ok: false as const,
      message: placed
        ? "Some fields need attention."
        : getApiErrorMessage(error),
    };
  };

  const create = async (values: PolicyPageFormValues) => {
    const created = await api.createPage(toPageCreate(values));
    queryClient.setQueryData(policyPageKeys.detail(created.id), created);
    await queryClient.invalidateQueries({ queryKey: policyPageKeys.lists() });
    notifications.show({
      color: "ink",
      title: "Draft created",
      message: `“${created.title}” is saved as a draft.`,
    });
    router.push(`${LIST_PATH}/${created.id}`);
  };

  /** @returns `false` when the operator declined the slug-change confirm. */
  const update = async (record: PageAdmin, values: PolicyPageFormValues) => {
    // The cache is the freshest word on `is_published` — a header Publish may
    // have landed since this closure was made.
    const current =
      queryClient.getQueryData<PageAdmin>(policyPageKeys.detail(record.id)) ??
      record;
    const slug = values.slug.trim();
    if (current.is_published && slug !== current.slug) {
      if (!(await confirmSlugChange(current.slug, slug))) return false;
    }
    const saved = await api.updatePage(record.id, toPageUpdate(values));
    queryClient.setQueryData(policyPageKeys.detail(record.id), saved);
    await queryClient.invalidateQueries({ queryKey: policyPageKeys.lists() });
    notifications.show({
      color: "ink",
      title: "Saved",
      message: saved.is_published
        ? `“${saved.title}” saved. ${STOREFRONT_DELAY_NOTE}`
        : `“${saved.title}” saved.`,
    });
    return true;
  };

  return (
    <FormWrapper<PolicyPageFormValues>
      hasDirtCheck
      finalSubmitFn={async (values) => {
        try {
          if (!page) {
            await create(values);
            return { ok: true };
          }
          if (await update(page, values)) return { ok: true };
          return {
            ok: false,
            message: "Not saved — the address is unchanged.",
          };
        } catch (error) {
          return failure(error);
        }
      }}
      initial={page ? toFormValues(page) : EMPTY_POLICY_PAGE_FORM}
      validation={[policyPageSchema]}
    >
      <FormShell
        description={
          page ? undefined : "Saved as a draft — publish it when it is ready."
        }
        headerHint={page ? <PolicyPageStatusBar page={page} /> : undefined}
        submitLabel={page ? "Save changes" : "Create page"}
        title={page ? page.title : "New policy page"}
        onBack={() => router.push(LIST_PATH)}
        onCancel={() => router.push(LIST_PATH)}
      >
        <Stack gap="xl">
          {page ? (
            <Stack gap="xs">
              {/* The header hint only shows from `lg`; below it the same
                  controls sit at the top of the body. */}
              <Box hiddenFrom="lg">
                <PolicyPageStatusBar page={page} />
              </Box>
              <Text c="dimmed" size="xs">
                Last updated (shown to shoppers):{" "}
                {formatBsWithGregorian(
                  page.last_updated_at_bs,
                  page.last_updated_at,
                )}
              </Text>
            </Stack>
          ) : null}
          <PolicyPageFields
            published={page?.is_published}
            registerSetFieldError={registerSetFieldError}
            savedSlug={page?.slug}
          />
        </Stack>
      </FormShell>
    </FormWrapper>
  );
}
