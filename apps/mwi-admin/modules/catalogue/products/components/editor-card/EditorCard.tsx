"use client";

import { FormSection } from "@peppermint/admin";
import { Alert, Card } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { useProductEditor } from "../product-editor/ProductEditor.context";
import { anchorId } from "../product-editor/ProductEditor.utils";
import type { EditorCardProps } from "./EditorCard.types";

/**
 * One region of the editor: a bordered card, a titled section inside it, and
 * — when the last save left this card's work unsaved — the reason, at the top
 * of the card it concerns rather than in a toast that has already gone.
 *
 * The page is two columns of unrelated regions, which is the case
 * `FormSection` alone (rules, no boxes) does not cover: without an edge, the
 * rail's short cards and the main column's long ones read as one ragged list.
 */
export function EditorCard({
  anchor,
  section,
  title,
  description,
  action,
  children,
}: EditorCardProps) {
  const { sectionErrors } = useProductEditor();
  const refusal = section ? sectionErrors[section] : undefined;

  return (
    <Card
      aria-label={title}
      component="section"
      id={anchorId(anchor)}
      p="md"
      radius="sm"
      style={{ scrollMarginTop: 16 }}
      withBorder
    >
      <FormSection action={action} description={description} title={title}>
        {refusal ? (
          <Alert
            color="red"
            icon={<WarningIcon aria-hidden size={16} />}
            p="xs"
            radius="sm"
            title="Not saved"
            variant="light"
          >
            {refusal}
          </Alert>
        ) : null}
        {children}
      </FormSection>
    </Card>
  );
}
