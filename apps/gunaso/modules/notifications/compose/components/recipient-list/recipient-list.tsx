"use client";

import { useState } from "react";

import { useFormInstance } from "@peppermint/admin";
import {
  ActionIcon,
  Badge,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { PlusIcon, TrashIcon } from "@peppermint/ui/icons";

import type {
  NotificationComposeFormValues,
  RecipientKind,
} from "../../notification-compose.types";
import type { RecipientListProps } from "./recipient-list.types";

/**
 * Recipients — added here, and nowhere else, once and for all.
 *
 * **The question:** who is this going to?
 *
 * **Recipients freeze the moment this is queued.** A later retry can never
 * reach an address that is not on this list at submit time — there is no
 * "add a recipient to an existing queued message" anywhere in this system, on
 * purpose (see the module's `docs/AI.md`). At least one `to` address is
 * required; `cc` is optional and may repeat.
 */
export function RecipientList({ error }: RecipientListProps) {
  const { form } = useFormInstance<NotificationComposeFormValues>();
  const [address, setAddress] = useState("");
  const [kind, setKind] = useState<RecipientKind>("to");

  const recipients = form.values.recipients;

  const handleAdd = () => {
    const trimmed = address.trim();
    if (!trimmed) return;
    form.insertListItem("recipients", {
      id: `draft-${Date.now()}-${trimmed}`,
      address: trimmed,
      kind,
    });
    setAddress("");
  };

  return (
    <Stack gap="sm">
      {recipients.length === 0 ? (
        <Text c="dimmed" size="sm">
          No recipients yet. Add at least one “to” address before this can be
          queued.
        </Text>
      ) : (
        <Stack gap={6}>
          {recipients.map((recipient, index) => (
            <Group
              key={recipient.id}
              gap="xs"
              justify="space-between"
              wrap="nowrap"
            >
              <Group gap={8} wrap="nowrap">
                <Text size="sm">{recipient.address}</Text>
                <Badge color="gray" size="xs" variant="light">
                  {recipient.kind}
                </Badge>
              </Group>
              <ActionIcon
                aria-label={`Remove ${recipient.address}`}
                color="red"
                size="sm"
                variant="subtle"
                onClick={() => form.removeListItem("recipients", index)}
              >
                <TrashIcon size={14} />
              </ActionIcon>
            </Group>
          ))}
        </Stack>
      )}

      {error ? (
        <Text c="red" size="xs">
          {error}
        </Text>
      ) : null}

      <Group align="flex-end" gap="xs" wrap="nowrap">
        <TextInput
          placeholder="name@example.com"
          size="xs"
          style={{ flex: 1 }}
          value={address}
          onChange={(event) => setAddress(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              handleAdd();
            }
          }}
        />
        <Select
          data={[
            { value: "to", label: "to" },
            { value: "cc", label: "cc" },
          ]}
          size="xs"
          value={kind}
          w={90}
          onChange={(next) => setKind((next as RecipientKind) ?? "to")}
        />
        <ActionIcon
          aria-label="Add recipient"
          size="lg"
          variant="light"
          onClick={handleAdd}
        >
          <PlusIcon size={16} />
        </ActionIcon>
      </Group>

      <Text c="dimmed" size="xs">
        At least one “to” is required. Recipients freeze the moment this is
        queued — a later retry can never reach an address that is not on this
        list.
      </Text>
    </Stack>
  );
}
