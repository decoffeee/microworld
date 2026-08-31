"use client";

import { useState } from "react";
import {
  Box,
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Textarea,
  useDisclosure,
  useQuery,
} from "@peppermint/ui";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";

import { tokens } from "@/config/design";
import {
  RETENTION_TRIGGER_LABEL,
  documentKeys,
  listRetentionPolicies,
  useCreateRetentionPolicy,
  type RetentionTrigger,
} from "@/lib/documents";
import type { RecordsPanelProps } from "../../Records.types";

/**
 * Retention schedules — the rules that decide when a record may be destroyed.
 *
 * Create only, and that is a contract fact rather than an omission: there is no
 * update endpoint, no delete, and `is_active` is returned but not settable.
 * Correcting a mistyped period means defining a new schedule and reassigning
 * every document on the old one, so the form says so before anyone types a
 * number they'll regret.
 */
export function RetentionPolicyPanel({ organizationId }: RecordsPanelProps) {
  const [opened, modal] = useDisclosure(false);
  const [key, setKey] = useState("");
  const [nameNp, setNameNp] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [days, setDays] = useState<number | string>(365);
  const [trigger, setTrigger] = useState<RetentionTrigger>("created");
  const [legalBasis, setLegalBasis] = useState("");

  const params = { organization_id: organizationId };
  const query = useQuery({
    queryKey: documentKeys.retentionPolicyList(params),
    queryFn: () => listRetentionPolicies(params),
    retry: false,
  });
  const create = useCreateRetentionPolicy(organizationId);

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            Retention schedules
          </Text>
          <Button
            size="compact-xs"
            variant="subtle"
            color="brand"
            leftSection={<PlusIcon size={13} aria-hidden />}
            onClick={modal.open}
          >
            Define a schedule
          </Button>
        </Group>

        {query.isLoading ? (
          <Skeleton height={40} radius="sm" />
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <Text size="sm" c="dimmed">
            No schedules yet. A document can&apos;t be disposed of without one.
          </Text>
        ) : (
          <Stack gap={0}>
            {query.data?.items.map((policy, index) => (
              <Stack
                key={policy.id}
                gap={2}
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Text size="sm" fw={500}>
                  {policy.display_name_en || policy.display_name_np}
                </Text>
                <Text size="xs" c="dimmed">
                  {policy.retention_days} days ·{" "}
                  {RETENTION_TRIGGER_LABEL[policy.retention_trigger]}
                  {policy.is_active ? "" : " · retired"}
                </Text>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>

      <Modal opened={opened} onClose={modal.close} title="Define a schedule">
        <Box p="md">
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              Schedules can&apos;t be edited or removed once created. Correcting
              one means defining a replacement and reassigning every document on
              it — so check the period before saving.
            </Text>
            <TextInput
              label="Key"
              description="A short identifier, unique in this organization."
              placeholder="general-correspondence"
              required
              value={key}
              onChange={(event) => setKey(event.currentTarget.value)}
            />
            <Group grow>
              <TextInput
                label="Name (Devanagari)"
                required
                value={nameNp}
                onChange={(event) => setNameNp(event.currentTarget.value)}
              />
              <TextInput
                label="Name (English)"
                value={nameEn}
                onChange={(event) => setNameEn(event.currentTarget.value)}
              />
            </Group>
            <Group grow>
              <NumberInput
                label="Keep for (days)"
                min={1}
                required
                value={days}
                onChange={setDays}
              />
              <Select
                label="Counting from"
                data={Object.entries(RETENTION_TRIGGER_LABEL).map(
                  ([value, label]) => ({ value, label }),
                )}
                value={trigger}
                onChange={(value) =>
                  value && setTrigger(value as RetentionTrigger)
                }
                allowDeselect={false}
              />
            </Group>
            <Textarea
              label="Legal basis"
              autosize
              minRows={2}
              value={legalBasis}
              onChange={(event) => setLegalBasis(event.currentTarget.value)}
            />
            <Group justify="flex-end" gap="sm">
              <Button variant="subtle" color="gray" onClick={modal.close}>
                Cancel
              </Button>
              <Button
                color="brand"
                loading={create.isPending}
                disabled={!key.trim() || !nameNp.trim() || !Number(days)}
                onClick={() =>
                  create.mutate(
                    {
                      key: key.trim(),
                      display_name_np: nameNp.trim(),
                      display_name_en: nameEn.trim() || undefined,
                      retention_days: Number(days),
                      retention_trigger: trigger,
                      legal_basis: legalBasis.trim() || undefined,
                    },
                    {
                      onSuccess: () => {
                        setKey("");
                        setNameNp("");
                        setNameEn("");
                        setLegalBasis("");
                        modal.close();
                      },
                    },
                  )
                }
              >
                Create schedule
              </Button>
            </Group>
          </Stack>
        </Box>
      </Modal>
    </Paper>
  );
}
