"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  FormSection,
  ModuleErrorBoundary,
  StatusBadge,
} from "@peppermint/admin";
import {
  Anchor,
  Box,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
  Title,
  VisuallyHidden,
} from "@peppermint/ui";
import { ArrowLeftIcon, ClockCounterClockwiseIcon } from "@peppermint/ui/icons";

import { formatBsWithGregorian } from "@/lib/bs";

import {
  ACTOR_TYPE_LABELS,
  CHANGES_DESCRIPTION,
  CHANGES_TITLE,
  CONTEXT_TITLE,
  EVENT_NOT_FOUND_NOTE,
  EVENT_NOT_FOUND_TITLE,
  METADATA_DESCRIPTION,
  METADATA_TITLE,
  OUTCOME_TONES,
  RECORD_TIMELINE_DESCRIPTION,
  RECORD_TIMELINE_LABEL,
  STAFF_ACTOR_HISTORICAL_NOTE,
  auditErrorCode,
} from "../../audit.constants";
import { useAuditEvent } from "../../audit.hooks";
import { auditRecordTimelineHref } from "../../audit.utils";
import { ChangesDiff } from "../../components/changes-diff";
import { CopyableId } from "../../components/copyable-id";
import { MetadataBag } from "../../components/metadata-bag";
import type { AuditEvent } from "../../audit.types";

/**
 * `/audit/[id]` — one event, in full.
 *
 * **The question:** exactly what happened, reported by whom, and is there
 * more history on the same record?
 *
 * `audit` §"Error codes": a missing event is the specific
 * `AUDIT_EVENT_NOT_FOUND` (404), not the generic `NOT_FOUND` — so this page
 * checks the code rather than treating every rejection the same way
 * (`decisions.md` §9: permission-denied and not-found are different refusal
 * screens, never one generic failure state).
 *
 * ## The YELLOW win lives here
 *
 * `audit` §"A record's timeline": there is no per-record history endpoint,
 * but `?entity_type=&entity_id=&order=asc` on `/audit` **is** one.
 * `auditRecordTimelineHref` builds that link, and every event with a scoped
 * `entity_id` carries the button. An event **not** scoped to one record
 * (`entity_id: null`) says so instead of rendering a dead button.
 */
export function ModuleAuditView() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const event = useAuditEvent(id);

  return (
    <ModuleErrorBoundary moduleName="Audit event" resetKeys={[id]}>
      <Stack gap="md" p="lg">
        <VisuallyHidden component="h1">Audit event</VisuallyHidden>

        <Anchor component={Link} href="/audit" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon size={12} />
            Audit log
          </Group>
        </Anchor>

        {event.isPending ? (
          <EventSkeleton />
        ) : event.isError ? (
          <EventFailure
            notFound={auditErrorCode(event.error) === "AUDIT_EVENT_NOT_FOUND"}
            onRetry={() => void event.refetch()}
          />
        ) : (
          <EventDetail event={event.data} />
        )}
      </Stack>
    </ModuleErrorBoundary>
  );
}

function EventDetail({ event }: { event: AuditEvent }) {
  return (
    <Stack gap="lg">
      <Stack gap={6}>
        <Group gap="sm" wrap="wrap">
          <Title order={1} size="h3">
            {event.action}
          </Title>
          <StatusBadge
            tones={OUTCOME_TONES}
            value={event.success ? "true" : "false"}
          />
        </Group>
        <Group gap="md" wrap="wrap">
          <Text fz="xs">{event.app_label}</Text>
          <Text c="dimmed" fz="xs">
            {formatBsWithGregorian(event.created_at_bs, event.created_at)}
          </Text>
        </Group>
      </Stack>

      <FormSection description={CHANGES_DESCRIPTION} title={CHANGES_TITLE}>
        <ChangesDiff changes={event.changes} />
      </FormSection>

      <FormSection description={METADATA_DESCRIPTION} title={METADATA_TITLE}>
        <MetadataBag metadata={event.metadata} />
      </FormSection>

      <FormSection title={CONTEXT_TITLE}>
        <ContextGrid event={event} />
      </FormSection>

      <FormSection
        description={RECORD_TIMELINE_DESCRIPTION}
        title={RECORD_TIMELINE_LABEL}
      >
        {event.entity_type && event.entity_id ? (
          <Button
            component={Link}
            href={auditRecordTimelineHref(event.entity_type, event.entity_id)}
            leftSection={<ClockCounterClockwiseIcon size={14} />}
            size="xs"
            variant="default"
          >
            View this record&apos;s timeline
          </Button>
        ) : (
          <Text c="dimmed" fz="xs">
            Not available — this action was not scoped to one record.
          </Text>
        )}
      </FormSection>
    </Stack>
  );
}

function ContextGrid({ event }: { event: AuditEvent }) {
  const actorLabel = ACTOR_TYPE_LABELS[event.actor_type];

  return (
    <Stack gap={8}>
      <ContextRow label="Actor type" value={actorLabel} />
      {event.actor_type === "staff" ? (
        <Text c="dimmed" fz={10}>
          {STAFF_ACTOR_HISTORICAL_NOTE}
        </Text>
      ) : null}
      <ContextRow label="Actor" value={event.actor_label || "—"} />
      <ContextRow
        label="Actor id"
        value={event.actor_id ? <CopyableId value={event.actor_id} /> : "—"}
      />
      <ContextRow label="IP address" value={event.ip_address || "—"} />
      <ContextRow label="Reason" value={event.reason || "—"} />
      <ContextRow label="Entity type" value={event.entity_type || "—"} />
      <ContextRow
        label="Entity id"
        value={event.entity_id ? <CopyableId value={event.entity_id} /> : "—"}
      />
    </Stack>
  );
}

function ContextRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Group gap="xs" justify="space-between" wrap="nowrap">
      <Text c="dimmed" fz="xs">
        {label}
      </Text>
      <Box fz="xs">{value}</Box>
    </Group>
  );
}

function EventSkeleton() {
  return (
    <Stack gap="md">
      <Skeleton height={28} radius="sm" width={280} />
      <Skeleton height={120} radius="sm" />
      <Skeleton height={120} radius="sm" />
      <Skeleton height={120} radius="sm" />
    </Stack>
  );
}

function EventFailure({
  notFound,
  onRetry,
}: {
  notFound: boolean;
  onRetry: () => void;
}) {
  if (notFound) {
    return (
      <Stack align="flex-start" gap="sm">
        <Title order={2} size="h4">
          {EVENT_NOT_FOUND_TITLE}
        </Title>
        <Text c="dimmed" size="sm">
          {EVENT_NOT_FOUND_NOTE}
        </Text>
        <Button component={Link} href="/audit" size="xs" variant="default">
          Back to the audit log
        </Button>
      </Stack>
    );
  }

  return (
    <Stack align="flex-start" gap="sm">
      <Text fw={600} fz="h4">
        That event could not be opened
      </Text>
      <Text c="dimmed" size="sm">
        Nothing has changed. Try again, or go back to the log.
      </Text>
      <Group gap="xs">
        <Button onClick={onRetry} size="xs" variant="default">
          Try again
        </Button>
        <Button component={Link} href="/audit" size="xs" variant="subtle">
          Back to the audit log
        </Button>
      </Group>
    </Stack>
  );
}

export default ModuleAuditView;
