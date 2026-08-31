"use client";

import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Textarea,
  useQuery,
  useDisclosure,
  Modal,
  Box,
} from "@peppermint/ui";
import { useState } from "react";
import { ScalesIcon } from "@phosphor-icons/react/dist/csr/Scales";

import { tokens } from "@/config/design";
import {
  documentKeys,
  listLegalHolds,
  usePlaceLegalHold,
  useReleaseLegalHold,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { HoldsPanelProps } from "../../DocumentDetail.types";

/**
 * Legal holds — what stops this record being destroyed while a matter is open.
 *
 * The count that matters is of **open** holds, not the most recent one. A
 * document can carry several at once, and releasing one does not free it; a
 * panel showing only the latest would leave someone baffled that disposal
 * still refuses.
 */
export function HoldsPanel({ documentId, organizationId }: HoldsPanelProps) {
  const [opened, modal] = useDisclosure(false);
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");

  const holds = useQuery({
    queryKey: documentKeys.holds(documentId, false),
    queryFn: () => listLegalHolds(documentId),
    retry: false,
  });

  const place = usePlaceLegalHold(documentId, organizationId ?? "");
  const release = useReleaseLegalHold(documentId, organizationId ?? "");

  const rows = holds.data?.items ?? [];
  const openCount = rows.filter((hold) => hold.is_open).length;

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            Legal holds
          </Text>
          <Button
            size="compact-xs"
            variant="subtle"
            color="brand"
            leftSection={<ScalesIcon size={13} aria-hidden />}
            onClick={modal.open}
          >
            Place a hold
          </Button>
        </Group>

        {holds.isLoading ? (
          <Skeleton height={30} radius="sm" />
        ) : rows.length === 0 ? (
          <Text size="sm" c="dimmed">
            No holds. Nothing is protecting this document from disposal.
          </Text>
        ) : (
          <Stack gap={0}>
            <Text
              size="xs"
              c={openCount > 0 ? tokens.accentDark : tokens.muted}
            >
              {openCount} open · {rows.length - openCount} released
            </Text>
            {rows.map((hold, index) => (
              <Group
                key={hold.id}
                justify="space-between"
                wrap="nowrap"
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Stack gap={2} style={{ minWidth: 0 }}>
                  <Text size="sm">{hold.reason}</Text>
                  <Text size="xs" c="dimmed">
                    {hold.reference ? `${hold.reference} · ` : ""}
                    Placed {formatGregorian(hold.placed_at)}
                    {hold.is_open ? "" : " · released"}
                  </Text>
                </Stack>
                {hold.is_open ? (
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="gray"
                    loading={release.isPending}
                    onClick={() =>
                      release.mutate({
                        holdId: hold.id,
                        payload: { reason: "Matter closed" },
                      })
                    }
                  >
                    Release
                  </Button>
                ) : null}
              </Group>
            ))}
          </Stack>
        )}
      </Stack>

      <Modal opened={opened} onClose={modal.close} title="Place a legal hold">
        <Box p="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              A hold stops this document being disposed of while a matter is
              open. It also protects the underlying file even where other
              documents share the same bytes.
            </Text>
            <Textarea
              label="Reason"
              autosize
              minRows={2}
              required
              value={reason}
              onChange={(event) => setReason(event.currentTarget.value)}
            />
            <TextInput
              label="Case reference"
              placeholder="Optional"
              value={reference}
              onChange={(event) => setReference(event.currentTarget.value)}
            />
            <Group justify="flex-end" gap="sm">
              <Button variant="subtle" color="gray" onClick={modal.close}>
                Cancel
              </Button>
              <Button
                color="brand"
                disabled={!reason.trim()}
                loading={place.isPending}
                onClick={() =>
                  place.mutate(
                    { reason: reason.trim(), reference: reference.trim() },
                    {
                      onSuccess: () => {
                        setReason("");
                        setReference("");
                        modal.close();
                      },
                    },
                  )
                }
              >
                Place hold
              </Button>
            </Group>
          </Stack>
        </Box>
      </Modal>
    </Paper>
  );
}
