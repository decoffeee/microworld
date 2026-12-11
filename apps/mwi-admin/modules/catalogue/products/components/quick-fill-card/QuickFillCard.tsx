"use client";

import { useState } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Box,
  Button,
  Collapse,
  Group,
  List,
  Stack,
  Text,
  Textarea,
  useClipboard,
} from "@peppermint/ui";
import {
  CheckIcon,
  CopySimpleIcon,
  InfoIcon,
  SparkleIcon,
  WarningCircleIcon,
} from "@peppermint/ui/icons";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { useFillCatalogue, useQuickFill } from "./QuickFillCard.hooks";
import type { FillReportViewProps } from "./QuickFillCard.types";
import { buildPrompt } from "./QuickFillCard.utils";

/**
 * Fill the page from Claude, in two steps.
 *
 * 1. **Copy prompt** puts a prompt on the clipboard that carries this shop's
 *    own brands, categories, options and filter values, and ends with the
 *    product's name (when the Name field has one — otherwise the operator
 *    types it in Claude).
 * 2. Claude answers with one JSON object; pasting it here fills every card.
 *    Names are matched to the catalogue, nothing is invented, and whatever
 *    did not match is listed under "Still to do".
 *
 * Nothing is saved: the fill is ordinary unsaved work, so Discard undoes it
 * and Save sends it like anything typed.
 */
export function QuickFillCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { product } = useProductEditor();
  const { catalogue, isError } = useFillCatalogue();
  const { fill, isFilling, error, report } = useQuickFill(catalogue);
  const clipboard = useClipboard({ timeout: 2000 });
  const [opened, setOpened] = useState(product === null);
  const [pasted, setPasted] = useState("");

  const name = form.values.name.trim();

  const copyPrompt = () => {
    if (catalogue) clipboard.copy(buildPrompt(catalogue, name));
  };

  return (
    <EditorCard
      action={
        <Button
          aria-expanded={opened}
          color="gray"
          onClick={() => setOpened((open) => !open)}
          size="compact-xs"
          variant="subtle"
        >
          {opened ? "Hide" : "Show"}
        </Button>
      }
      anchor="fill"
      description="Let Claude research the product, then paste its answer to fill this page."
      title="Fill from Claude"
    >
      <Collapse expanded={opened}>
        <Stack gap="md">
          <Stack gap={6}>
            <Group gap="sm">
              <Button
                disabled={!catalogue}
                leftSection={
                  clipboard.copied ? (
                    <CheckIcon aria-hidden size={16} />
                  ) : (
                    <CopySimpleIcon aria-hidden size={16} />
                  )
                }
                loading={!catalogue && !isError}
                onClick={copyPrompt}
                size="sm"
                variant="default"
              >
                {clipboard.copied ? "Prompt copied" : "1. Copy prompt"}
              </Button>
              <Text c="dimmed" size="xs">
                {name
                  ? `It ends with “${name}”. Paste it into Claude with web search on.`
                  : "Paste it into Claude, then type the product's name at the end."}
              </Text>
            </Group>
            {isError ? (
              <Text c="red" size="xs">
                The catalogue lists the prompt needs could not be loaded. Reload
                the page and try again.
              </Text>
            ) : null}
            {clipboard.error ? (
              <Text c="red" size="xs">
                The browser refused the clipboard. Allow clipboard access for
                this site and try again.
              </Text>
            ) : null}
          </Stack>

          <Textarea
            autosize
            description="Paste Claude's whole answer here. Its copy button copies all of it."
            disabled={isLoading}
            error={error}
            label="Claude's answer"
            maxRows={10}
            minRows={3}
            placeholder={'```json\n{ "name": "…" }\n```'}
            value={pasted}
            onChange={(event) => setPasted(event.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button
              disabled={!catalogue || isLoading || pasted.trim() === ""}
              leftSection={<SparkleIcon aria-hidden size={16} />}
              loading={isFilling}
              onClick={() => fill(pasted)}
              size="sm"
            >
              2. Fill the page
            </Button>
          </Group>

          <Box aria-live="polite" role="status">
            {isFilling ? (
              <Text c="dimmed" size="sm">
                Filled the page. Downloading the images…
              </Text>
            ) : null}
            {report && !isFilling ? <ReportView report={report} /> : null}
          </Box>
        </Stack>
      </Collapse>
    </EditorCard>
  );
}

function ReportView({ report }: FillReportViewProps) {
  const images =
    report.imagesAdded > 0
      ? `${report.imagesAdded} ${report.imagesAdded === 1 ? "image" : "images"} added to Media`
      : "";
  const filled = [...report.filled, images].filter(Boolean).join(", ");

  return (
    <Stack gap="sm">
      <Alert
        color="ink"
        icon={<InfoIcon aria-hidden size={16} />}
        p="xs"
        radius="sm"
        title="Filled. Nothing is saved yet."
        variant="light"
      >
        {filled ? `${filled}.` : "Nothing new to fill."} Check every card before
        you save, especially the prices.
      </Alert>
      {report.notes.length > 0 || report.failedImages.length > 0 ? (
        <Alert
          color="gray"
          icon={<WarningCircleIcon aria-hidden size={16} />}
          p="xs"
          radius="sm"
          title="Still to do"
          variant="light"
        >
          <List size="sm" spacing={4}>
            {report.notes.map((note) => (
              <List.Item key={note}>{note}</List.Item>
            ))}
            {report.failedImages.map((image) => (
              <List.Item key={image.url}>
                {image.reason}{" "}
                <Anchor
                  href={image.url}
                  rel="noreferrer"
                  size="sm"
                  target="_blank"
                >
                  Open the image
                </Anchor>
                , save it, then drop it into Media.
              </List.Item>
            ))}
          </List>
        </Alert>
      ) : null}
    </Stack>
  );
}
