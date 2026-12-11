"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
} from "@peppermint/ui";
import { XIcon } from "@peppermint/ui/icons";

import { ProductPicker } from "@/components";

import { RELATED_RELATION_LABELS } from "../../products.constants";
import type {
  ProductEditorValues,
  RelatedDraft,
  RelatedRelation,
} from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { newKey } from "../product-editor/ProductEditor.utils";

const RELATIONS: { value: RelatedRelation; label: string }[] = [
  { value: "similar", label: RELATED_RELATION_LABELS.similar },
  { value: "accessory", label: RELATED_RELATION_LABELS.accessory },
];

/**
 * Products shown alongside this one. Picking one adds it to the list at once —
 * staged, linked on Save — and the relation is chosen on the row.
 *
 * A saved link's relation is a fact, not a control: there is no endpoint that
 * changes it, only unlink and link again.
 */
export function RelatedCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { product } = useProductEditor();

  const related = form.values.related;
  const setRelated = (next: RelatedDraft[]) =>
    form.setFieldValue("related", next);
  const patch = (key: string, change: Partial<RelatedDraft>) =>
    setRelated(
      related.map((link) => (link.key === key ? { ...link, ...change } : link)),
    );

  const excludeIds = [
    ...(product ? [product.id] : []),
    ...related.map((link) => link.product_id),
  ];

  return (
    <EditorCard
      anchor="related"
      description="Shown on this product's page while they are on the storefront. The link is one-way."
      section="related"
      title="Related products"
    >
      {related.length > 0 ? (
        <Stack gap={6}>
          {related.map((link) => (
            <Group
              gap="sm"
              justify="space-between"
              key={link.key}
              wrap="nowrap"
            >
              <Text
                c={link.removed ? "dimmed" : undefined}
                lineClamp={1}
                size="sm"
                td={link.removed ? "line-through" : undefined}
              >
                {link.name}
              </Text>
              <Group gap="xs" wrap="nowrap">
                {link.removed ? (
                  <>
                    <Text c="dimmed" size="xs">
                      Unlinked when you save
                    </Text>
                    <Button
                      disabled={isLoading}
                      onClick={() => patch(link.key, { removed: false })}
                      size="compact-xs"
                      variant="default"
                    >
                      Undo
                    </Button>
                  </>
                ) : link.link_id === null ? (
                  <SegmentedControl
                    aria-label={`How ${link.name} relates`}
                    data={RELATIONS}
                    disabled={isLoading}
                    size="xs"
                    value={link.relation}
                    onChange={(value) =>
                      patch(link.key, {
                        relation:
                          value === "accessory" ? "accessory" : "similar",
                      })
                    }
                  />
                ) : (
                  <Badge color="gray">
                    {RELATED_RELATION_LABELS[link.relation]}
                  </Badge>
                )}
                {link.removed ? null : (
                  <ActionIcon
                    aria-label={`Unlink ${link.name}`}
                    color="gray"
                    disabled={isLoading}
                    onClick={() =>
                      link.link_id === null
                        ? setRelated(
                            related.filter((row) => row.key !== link.key),
                          )
                        : patch(link.key, { removed: true })
                    }
                    size="sm"
                    variant="subtle"
                  >
                    <XIcon size={14} />
                  </ActionIcon>
                )}
              </Group>
            </Group>
          ))}
        </Stack>
      ) : null}

      {/* Keyed by the list's length: a pick is consumed into the list, and the
          picker starts over empty rather than holding the last name. */}
      <ProductPicker
        key={related.length}
        disabled={isLoading}
        excludeIds={excludeIds}
        label={related.length === 0 ? "Add a product" : "Add another"}
        placeholder="Search by name or SKU"
        value={null}
        onChange={(id, option) => {
          if (!id || !option) return;
          setRelated([
            ...related,
            {
              key: newKey("related"),
              link_id: null,
              product_id: id,
              name: option.name,
              relation: "similar",
              removed: false,
            },
          ]);
        }}
      />
    </EditorCard>
  );
}
