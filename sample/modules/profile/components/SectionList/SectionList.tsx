"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { LockKeyIcon } from "@phosphor-icons/react/dist/csr/LockKey";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";

import { tokens } from "@/config/design";
import {
  SECTION_PERMISSION_BASE,
  type VerificationStatus,
} from "@/lib/profiles";
import { MonoText } from "@/components";
import { SectionFormModal } from "../SectionFormModal";
import { VerificationBadge } from "../VerificationBadge";
import { displayValue, fieldValue, recordId } from "../../profileView";
import type { SectionRecord } from "../../profileView";
import type { SectionListProps } from "../../Profile.types";

/**
 * One section's records — the same component for all thirteen.
 *
 * Every state the section can be in is rendered rather than collapsed into
 * "empty": permission-denied (the actor holds no binding for this section's
 * key), undisclosed (an audited section not yet asked for), loading, failed,
 * and genuinely empty all read differently, because they mean different things
 * and imply different next steps.
 */
export function SectionList({
  data,
  profileId,
  organizationId,
  readOnly,
}: SectionListProps) {
  const { definition } = data;
  const [editing, setEditing] = useState<SectionRecord | null>(null);
  const [adding, setAdding] = useState(false);

  const openEdit = (row: SectionRecord) => {
    setEditing(row);
    setAdding(false);
  };
  const closeModal = () => {
    setEditing(null);
    setAdding(false);
  };

  const body = () => {
    if (data.isDenied) {
      return (
        <Alert
          variant="light"
          color="gray"
          icon={<LockKeyIcon size={15} aria-hidden />}
        >
          <Stack gap={4}>
            <Text size="sm">
              Your account can&apos;t see {definition.title.toLowerCase()}. An
              administrator has to grant that permission.
            </Text>
            <Text size="xs" c="dimmed">
              Needs{" "}
              <MonoText>
                {SECTION_PERMISSION_BASE[definition.segment]}.list
              </MonoText>
            </Text>
          </Stack>
        </Alert>
      );
    }

    if (data.isUndisclosed) {
      return (
        <Stack gap="xs" align="flex-start">
          <Text size="sm" c="dimmed">
            {definition.description}
          </Text>
          <Button
            variant="light"
            color="brand"
            size="compact-sm"
            leftSection={<EyeIcon size={14} aria-hidden />}
            onClick={data.disclose}
          >
            Show {definition.title.toLowerCase()}
          </Button>
          <Text size="xs" c={tokens.muted}>
            Opening this records that you looked, even though it&apos;s your own
            profile.
          </Text>
        </Stack>
      );
    }

    if (data.isLoading) {
      return (
        <Stack gap={6}>
          <Skeleton height={16} radius="sm" />
          <Skeleton height={16} radius="sm" w="70%" />
        </Stack>
      );
    }

    if (data.isError) {
      return (
        <Group gap="sm">
          <Text size="sm" c="dimmed">
            Couldn&apos;t load {definition.title.toLowerCase()}.
          </Text>
          <Button variant="subtle" size="compact-xs" onClick={data.refetch}>
            Try again
          </Button>
        </Group>
      );
    }

    if (data.rows.length === 0) {
      return (
        <Text size="sm" c="dimmed">
          {definition.description}
        </Text>
      );
    }

    return (
      <Stack gap={0}>
        {data.rows.map((row, index) => {
          const primary = displayValue(
            fieldValue(row, definition.primaryField),
          );
          const secondary = (definition.secondaryFields ?? [])
            .map((name) => {
              const field = definition.fields.find((f) => f.name === name);
              const labels =
                field?.control.kind === "select"
                  ? field.control.options
                  : undefined;
              return displayValue(fieldValue(row, name), labels);
            })
            .filter(Boolean)
            .join(" · ");
          const status = definition.verifiable
            ? (fieldValue(row, "verification_status") as VerificationStatus)
            : null;
          const inactive =
            definition.deactivatable && fieldValue(row, "is_active") === false;

          return (
            <Group
              key={recordId(row) || index}
              justify="space-between"
              wrap="nowrap"
              py={10}
              style={{
                borderTop: index === 0 ? undefined : `1px solid ${tokens.line}`,
                opacity: inactive ? 0.55 : 1,
              }}
            >
              <Stack gap={2} style={{ minWidth: 0 }}>
                <Group gap={8} wrap="nowrap">
                  <Text size="sm" fw={500} truncate>
                    {primary || "—"}
                  </Text>
                  {status ? (
                    <VerificationBadge status={status} compact />
                  ) : null}
                  {inactive ? (
                    <Text size="xs" c={tokens.muted}>
                      Not active
                    </Text>
                  ) : null}
                </Group>
                {secondary ? (
                  <Text size="xs" c="dimmed" truncate>
                    {secondary}
                  </Text>
                ) : null}
              </Stack>

              {readOnly ? null : (
                <Button
                  variant="subtle"
                  color="gray"
                  size="compact-xs"
                  aria-label={`Edit this ${definition.singular}`}
                  onClick={() => openEdit(row)}
                >
                  <PencilSimpleIcon size={14} aria-hidden />
                </Button>
              )}
            </Group>
          );
        })}
      </Stack>
    );
  };

  const canAdd =
    !readOnly && !data.isDenied && !data.isUndisclosed && !data.isLoading;

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            {definition.title}
          </Text>
          {canAdd ? (
            <Button
              variant="subtle"
              size="compact-xs"
              color="brand"
              leftSection={<PlusIcon size={13} aria-hidden />}
              onClick={() => setAdding(true)}
            >
              Add
            </Button>
          ) : null}
        </Group>

        {body()}
      </Stack>

      {adding || editing ? (
        <SectionFormModal
          definition={definition}
          profileId={profileId}
          organizationId={organizationId}
          opened
          onClose={closeModal}
          record={editing}
        />
      ) : null}
    </Paper>
  );
}
