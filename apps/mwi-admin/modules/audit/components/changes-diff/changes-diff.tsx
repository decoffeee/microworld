"use client";

import { Table, Text } from "@peppermint/ui";

import { Mono } from "@/components";

import { CHANGES_EMPTY_NOTE } from "../../audit.constants";
import { formatJsonValue } from "../../audit.utils";
import type { ChangesDiffProps } from "./changes-diff.types";

/**
 * `changes` as a before/after diff (`audit` view page's "What changed"
 * section) — `Object.entries`, generic and `unknown`-valued, because there is
 * no schema to type against and inventing one breaks the first time an app
 * adds a key (`audit` §Models).
 *
 * **Not every field of the changed record appears here** — only the ones the
 * emitting app judged meaningful. This is why the section title is "What
 * changed, as reported", never "Before and after": the latter promises a
 * completeness this data does not have.
 */
export function ChangesDiff({ changes }: ChangesDiffProps) {
  const entries = Object.entries(changes);

  if (entries.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        {CHANGES_EMPTY_NOTE}
      </Text>
    );
  }

  return (
    <Table fz="xs" verticalSpacing={6}>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>Field</Table.Th>
          <Table.Th>From</Table.Th>
          <Table.Th>To</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {entries.map(([field, diff]) => (
          <Table.Tr key={field}>
            <Table.Td>
              <Mono>{field}</Mono>
            </Table.Td>
            <Table.Td style={{ wordBreak: "break-word" }}>
              {formatJsonValue(diff.from)}
            </Table.Td>
            <Table.Td style={{ wordBreak: "break-word" }}>
              {formatJsonValue(diff.to)}
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
