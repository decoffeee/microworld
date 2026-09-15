"use client";

import { useState } from "react";

import {
  Badge,
  Button,
  Group,
  Modal,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  notifications,
} from "@peppermint/ui";
import { PlusIcon, TrashIcon } from "@peppermint/ui/icons";
import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import { RELATED_RELATION_LABELS } from "../../products.constants";
import { useDeleteRelated } from "../../products.hooks";
import type { RelatedFormValues } from "../../products.types";
import type { RelatedTabProps } from "./RelatedTab.types";

const schema = z.object({
  to_product: z.string().min(1, "Choose a product."),
  relation: z.enum(["similar", "accessory"]),
});

/**
 * Related products — two fields, no sections (`forms.md` §2f). The picker
 * **excludes this product** so `INVENTORY_RELATED_SELF_LINK` is prevented by
 * construction rather than reported after the fact.
 *
 * Unlink is admin-available, not superadmin-gated, and it deletes by the
 * **link's** id (`related[].link_id`) — never the target product's id.
 */
export function RelatedTab({ product }: RelatedTabProps) {
  const [adding, setAdding] = useState(false);
  const queryClient = useQueryClient();
  const deleteRelated = useDeleteRelated(product.id);

  const { data } = useQuery({
    queryKey: productKeys.list({ scope: "related-picker" }),
    queryFn: () => api.listProducts({ page: 1, pageSize: 100 }),
  });
  const options = (data?.rows ?? [])
    .filter((row) => row.id !== product.id)
    .map((row) => ({ value: row.id, label: row.name }));

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={() => setAdding(true)}
          size="xs"
        >
          Add related product
        </Button>
      </Group>

      {product.related.length === 0 ? (
        <Text c="dimmed" size="sm">
          No related products yet.
        </Text>
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Product</Table.Th>
              <Table.Th>Relation</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {product.related.map((link) => (
              <Table.Tr key={link.link_id}>
                <Table.Td>{link.name}</Table.Td>
                <Table.Td>
                  <Badge color="gray">
                    {RELATED_RELATION_LABELS[link.relation]}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Button
                    color="red"
                    leftSection={<TrashIcon size={14} />}
                    onClick={() => deleteRelated.mutate(link.link_id)}
                    size="xs"
                    variant="subtle"
                  >
                    Unlink
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal
        onClose={() => setAdding(false)}
        opened={adding}
        title="Add related product"
      >
        <FormWrapper<RelatedFormValues>
          finalSubmitFn={async (values) => {
            try {
              await api.createRelated(product.id, values);
              await queryClient.invalidateQueries({
                queryKey: productKeys.detail(product.id),
              });
              notifications.show({
                color: "ink",
                title: "Added",
                message: "Related product added.",
              });
              setAdding(false);
              return { ok: true };
            } catch (error) {
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
          initial={{ to_product: "", relation: "similar" }}
          validation={[schema]}
        >
          <RelatedFields options={options} />
        </FormWrapper>
      </Modal>
    </Stack>
  );
}

function RelatedFields({
  options,
}: {
  options: { value: string; label: string }[];
}) {
  const { form } = useFormInstance<RelatedFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="sm" p="md">
      <Select
        data={options}
        disabled={isLoading}
        label="Product"
        required
        searchable
        {...form.getInputProps("to_product")}
      />
      <SegmentedControl
        data={[
          { label: "Similar", value: "similar" },
          { label: "Accessory", value: "accessory" },
        ]}
        disabled={isLoading}
        value={form.values.relation}
        onChange={(value) =>
          form.setFieldValue("relation", value as RelatedFormValues["relation"])
        }
      />
      <Group justify="flex-end">
        <Button loading={isLoading} onClick={handleSubmit} size="sm">
          Add
        </Button>
      </Group>
    </Stack>
  );
}
