"use client";

import { useEffect, useMemo, useRef } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Autocomplete,
  Box,
  Button,
  Group,
  Stack,
  Switch,
  Textarea,
} from "@peppermint/ui";

import { MarkdownField } from "@/components";

import {
  FAQ_LIMITS,
  FAQ_STOREFRONT_LAG,
  FAQ_TOPIC_HELPER,
} from "../../faq.constants";
import { useFaqList } from "../../faq.hooks";
import { faqSchema } from "../../faq.schema";
import { useFaqServerErrors } from "../../faq.store";
import type { FaqFieldErrors, FaqFormValues } from "../../faq.types";
import { distinctTopics } from "../../faq.utils";

import type { FaqFormFieldsProps, FaqFormProps } from "./FaqForm.types";

/**
 * The FAQ create / edit form — four fields, in the modal.
 *
 * `ModalTableShell` owns the request, so `finalSubmitFn` only hands the values
 * to the shell's `onSubmit`. `position` is never a field: a new question goes
 * last, and order changes through ↑/↓ on the list.
 *
 * ### Output contract
 *
 * Client validation is `faqSchema`; a server refusal arrives through
 * `useFaqServerErrors` and lands on the field it names (the unsafe-answer
 * sentence under the answer editor). Pending is the Save button's `loading`.
 */
export function FaqForm({ initialValues, onSubmit, isLoading }: FaqFormProps) {
  return (
    <FormWrapper<FaqFormValues>
      initial={{
        question: initialValues?.question ?? "",
        answer: initialValues?.answer ?? "",
        topic: initialValues?.topic ?? "",
        // A new question starts as a draft: it is written first, shown later.
        is_published: initialValues?.is_published ?? false,
      }}
      validation={[faqSchema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <FaqFormFields isLoading={isLoading} />
    </FormWrapper>
  );
}

function FaqFormFields({ isLoading }: FaqFormFieldsProps) {
  const { form } = useFormInstance<FaqFormValues>();
  const { handleSubmit } = useFormControls();
  const { data } = useFaqList();
  const serverErrors = useFaqServerErrors((state) => state.errors);
  const applied = useRef<FaqFieldErrors | null>(null);

  const topics = useMemo(() => distinctTopics(data?.rows ?? []), [data]);

  // Copy a new server refusal onto the form once. Runs after every render but
  // acts only when the store holds a refusal it has not applied yet — so the
  // operator editing a field (which clears that field's error) is not
  // overruled on the next render.
  useEffect(() => {
    if (applied.current === serverErrors) return;
    applied.current = serverErrors;
    if (Object.keys(serverErrors).length > 0) form.setErrors(serverErrors);
  });

  // The modal closing must not leave this refusal for the next one.
  useEffect(() => () => useFaqServerErrors.getState().clear(), []);

  return (
    // The shell restores no padding inside the modal — the form owns it.
    <Box p="md">
      <Stack gap="sm">
        <Textarea
          autosize
          autoFocus
          disabled={isLoading}
          label="Question"
          maxRows={5}
          minRows={2}
          withAsterisk
          {...form.getInputProps("question")}
          description={`${form.values.question.length} / ${FAQ_LIMITS.question}`}
        />

        <MarkdownField
          disabled={isLoading}
          label="Answer"
          maxLength={FAQ_LIMITS.answer}
          name="answer"
          required
        />

        <Autocomplete
          data={topics}
          description={FAQ_TOPIC_HELPER}
          disabled={isLoading}
          label="Topic"
          maxLength={FAQ_LIMITS.topic}
          placeholder="Delivery"
          {...form.getInputProps("topic")}
        />

        <Switch
          checked={form.values.is_published}
          description={`Published questions appear on the storefront. ${FAQ_STOREFRONT_LAG}`}
          disabled={isLoading}
          label="Published"
          onChange={(event) =>
            form.setFieldValue("is_published", event.currentTarget.checked)
          }
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
