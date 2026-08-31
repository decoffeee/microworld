"use client";

import { Group, Stack, Table, Text, UnstyledButton } from "@peppermint/ui";

import { StatusPill } from "@/components";
import { tokens } from "@/config/design";
import {
  CLASSIFICATION_LABEL,
  DOCUMENT_STATUS_LABEL,
  isElevatedClassification,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { DocumentTableProps } from "../../Documents.types";

/**
 * The document list.
 *
 * Columns are the ones a decision actually turns on — what it is, how sensitive
 * it is, whether it is still in circulation, and when it arrived. Deliberately
 * no "downloadable?" column: the list shape omits version data entirely (it
 * would cost a query per row), so that answer only exists on the detail.
 */
export function DocumentTable({ documents, onOpen }: DocumentTableProps) {
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table highlightOnHover verticalSpacing="sm">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Title</Table.Th>
            <Table.Th w={140}>Sensitivity</Table.Th>
            <Table.Th w={110}>Status</Table.Th>
            <Table.Th w={130}>Added</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {documents.map((doc) => {
            const title =
              doc.title_en || doc.title_np || doc.title_romanized || "Untitled";
            return (
              <Table.Tr key={doc.id}>
                <Table.Td>
                  <UnstyledButton
                    onClick={() => onOpen(doc.id)}
                    aria-label={`Open ${title}`}
                  >
                    <Stack gap={2}>
                      <Text size="sm" fw={600} c={tokens.ink}>
                        {title}
                      </Text>
                      {doc.title_np && doc.title_en ? (
                        <Text size="xs" c="dimmed">
                          {doc.title_np}
                        </Text>
                      ) : null}
                    </Stack>
                  </UnstyledButton>
                </Table.Td>
                <Table.Td>
                  <Group gap={5}>
                    <StatusPill
                      dot={isElevatedClassification(doc.classification)}
                    >
                      {CLASSIFICATION_LABEL[doc.classification]}
                    </StatusPill>
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Text size="xs">
                    {DOCUMENT_STATUS_LABEL[doc.document_status]}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="xs" c="dimmed">
                    {formatGregorian(doc.created_at)}
                  </Text>
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
