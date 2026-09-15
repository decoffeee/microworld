"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Box, Button, Group, Stack, Text, TextInput } from "@peppermint/ui";
import { z } from "zod";

import { IMAGE_DESCRIBE_NOTE } from "../../products.constants";
import type { ImageDescribeFormValues } from "../../products.types";
import type { ImageDescribeFormProps } from "./ImageDescribeForm.types";

const schema = z.object({
  items: z.array(
    z.object({
      altText: z.string().trim().min(1, "Alt text is required."),
    }),
  ),
});

/**
 * The compact "describe these images" step (`forms.md` §2e). `alt_text` is
 * required by the API, so a drop does not upload straight through — it opens
 * this one `TextInput` per file first. Uploading before demanding alt text
 * would leave a row on the server the form still calls invalid.
 */
export function ImageDescribeForm({ files, onSubmit }: ImageDescribeFormProps) {
  const initial: ImageDescribeFormValues = {
    items: files.map(() => ({ altText: "" })),
  };

  return (
    <FormWrapper<ImageDescribeFormValues>
      finalSubmitFn={async (values) => {
        await onSubmit(values.items.map((item) => item.altText));
        return { ok: true };
      }}
      initial={initial}
      validation={[schema]}
    >
      <Fields files={files} />
    </FormWrapper>
  );
}

function Fields({ files }: { files: File[] }) {
  const { form } = useFormInstance<ImageDescribeFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Box p="md">
      <Stack gap="md">
        <Text c="dimmed" size="xs">
          {IMAGE_DESCRIBE_NOTE}
        </Text>
        {files.map((file, index) => (
          <TextInput
            disabled={isLoading}
            key={`${file.name}-${index}`}
            label={file.name}
            required
            {...form.getInputProps(`items.${index}.altText`)}
          />
        ))}
        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="sm">
            Upload
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
