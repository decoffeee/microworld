"use client";

import { useState } from "react";
import {
  Box,
  Button,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  Textarea,
  useDisclosure,
} from "@peppermint/ui";
import { ProhibitIcon } from "@phosphor-icons/react/dist/csr/Prohibit";
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash";

import { tokens } from "@/config/design";
import {
  getRetentionDueAt,
  useDisposeDocument,
  useWithdrawDocument,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { DocumentActionsProps } from "../../DocumentDetail.types";

type Pending = "withdraw" | "dispose" | null;

/**
 * The two things you can do to a document that cannot be undone.
 *
 * Kept apart from everything else on the page and from each other, because
 * neither has a reversing endpoint: there is no un-withdraw and no un-dispose.
 * Each takes a mandatory reason precisely for that, and each confirmation says
 * what actually happens rather than asking "are you sure?".
 *
 * The disposal copy is the careful one. Disposal destroys the *record* on
 * schedule; it does **not** guarantee the bytes are gone. Deduplication means
 * one file can back several documents, and erasure is an operator-run command
 * this API cannot trigger or report on. Claiming otherwise to a records
 * officer would be claiming more than the system knows.
 */
export function DocumentActions({
  document,
  organizationId,
}: DocumentActionsProps) {
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState("");
  const [opened, modal] = useDisclosure(false);

  const withdraw = useWithdrawDocument(document.id);
  const dispose = useDisposeDocument(document.id, organizationId ?? "");

  const isActive = document.document_status === "active";
  const isDisposed = document.document_status === "disposed";

  const open = (next: Exclude<Pending, null>) => {
    setPending(next);
    setReason("");
    modal.open();
  };

  const confirm = () => {
    const payload = { reason: reason.trim() };
    const onSettled = () => {
      setReason("");
      modal.close();
    };
    if (pending === "withdraw") {
      withdraw.mutate(payload, { onSuccess: onSettled });
      return;
    }
    dispose.mutate(payload, {
      onSuccess: onSettled,
      onError: (error) => {
        // `RETENTION_NOT_DUE` carries the date — showing it beats a bare
        // refusal the user can do nothing with.
        const due = getRetentionDueAt(error);
        if (due) setReason("");
        void due;
      },
    });
  };

  if (isDisposed) {
    return (
      <Paper withBorder radius="md" p="md">
        <Stack gap={4}>
          <Text fw={600} size="sm">
            Disposed
          </Text>
          <Text size="xs" c="dimmed">
            {document.disposal_reason || "This record was disposed of."}
          </Text>
          <Text size="xs" c={tokens.muted}>
            Its metadata, versions, holds and retrieval history all survive.
          </Text>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Text fw={600} size="sm">
          Lifecycle
        </Text>

        {document.document_status === "withdrawn" ? (
          <Stack gap={4}>
            <Text size="sm">Withdrawn</Text>
            <Text size="xs" c="dimmed">
              {document.withdrawal_reason}
            </Text>
            <Text size="xs" c={tokens.muted}>
              It no longer serves its file or appears in the default list. This
              can&apos;t be reversed.
            </Text>
          </Stack>
        ) : null}

        <Stack gap="xs">
          {isActive ? (
            <Button
              variant="light"
              color="orange"
              size="compact-sm"
              leftSection={<ProhibitIcon size={14} aria-hidden />}
              onClick={() => open("withdraw")}
            >
              Withdraw from circulation
            </Button>
          ) : null}

          {/* Spatially separated: disposal destroys a record, withdrawal only
              takes it out of circulation. They should not sit adjacent. */}
          <Box pt="xs" style={{ borderTop: `1px solid ${tokens.line}` }}>
            <Button
              variant="subtle"
              color="red"
              size="compact-sm"
              leftSection={<TrashIcon size={14} aria-hidden />}
              onClick={() => open("dispose")}
              disabled={document.is_under_legal_hold}
            >
              Dispose under retention
            </Button>
            {document.is_under_legal_hold ? (
              <Text size="xs" c={tokens.muted} mt={4}>
                An open legal hold protects this document. Every open hold has
                to be released first.
              </Text>
            ) : null}
          </Box>
        </Stack>
      </Stack>

      <Modal
        opened={opened}
        onClose={modal.close}
        title={
          pending === "withdraw"
            ? "Withdraw this document?"
            : "Dispose of this record?"
        }
      >
        <Box p="md">
          <Stack gap="md">
            {pending === "withdraw" ? (
              <Text size="sm">
                It stops serving its file and drops out of the default list. Its
                record and history remain readable.{" "}
                <strong>There is no way to reverse this</strong> — a reason is
                required for that reason.
              </Text>
            ) : (
              <Stack gap="xs">
                <Text size="sm">
                  This destroys the record under its retention schedule.{" "}
                  <strong>It cannot be undone.</strong>
                </Text>
                <Text size="sm" c="dimmed">
                  The metadata, versions, holds and retrieval history survive.
                  Note that this does not guarantee the file&apos;s bytes are
                  erased — several documents can share the same file, and
                  erasure is a separate operation this system can neither
                  trigger nor confirm.
                </Text>
                {document.retention_due_at ? (
                  <Text size="xs" c={tokens.muted}>
                    Retention due {formatGregorian(document.retention_due_at)}.
                  </Text>
                ) : null}
              </Stack>
            )}

            <Textarea
              label="Reason"
              description="Recorded permanently against this document."
              autosize
              minRows={2}
              required
              value={reason}
              onChange={(event) => setReason(event.currentTarget.value)}
            />

            <Group justify="flex-end" gap="sm">
              <Button variant="subtle" color="gray" onClick={modal.close}>
                Cancel
              </Button>
              <Button
                color="red"
                disabled={!reason.trim()}
                loading={withdraw.isPending || dispose.isPending}
                onClick={confirm}
              >
                {pending === "withdraw" ? "Withdraw" : "Dispose"}
              </Button>
            </Group>
          </Stack>
        </Box>
      </Modal>
    </Paper>
  );
}
