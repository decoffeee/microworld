"use client";

import Link from "next/link";

import {
  Anchor,
  Badge,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { PaperPlaneTiltIcon, TagIcon } from "@peppermint/ui/icons";

import { useClassification } from "../../../classification/classification.hooks";
import { FORWARDING_EVENT_STATUS_LABEL } from "../../../forwarding/forwarding.constants";
import { useForwardingEvents } from "../../../forwarding/forwarding.hooks";
import type { ForwardingEvent } from "../../../forwarding/forwarding.types";
import type {
  HandoffBodyProps,
  HandoffCardProps,
  HandoffHalfProps,
} from "./handoff-card.types";

/**
 * Classification and forwarding, side by side, in the order they happen.
 *
 * **The question:** what kind of complaint is this, who has it now, and which
 * of the two is holding up the other?
 *
 * They are two separate tabs, and nothing on the workspace said that one gates
 * the other: a complaint cannot sensibly be handed to a government body before
 * anyone has decided what kind of complaint it is. Putting the two halves in
 * one card, in that order, is the smallest thing that says so.
 *
 * Each half reports state and links into its own tab. **Neither half is a
 * control** — assigning a classification and drafting a handoff are both real
 * pieces of work with their own screens, and a shortcut from here would land an
 * operator mid-form with no context.
 *
 * ## Output contract
 *
 * - **Loading** — a skeleton per half; the two reads are independent and the
 *   card does not wait for both.
 * - **Empty** — "Unclassified" and "No handoff yet" are the expected states of
 *   a young complaint, worded as facts rather than as warnings.
 * - **Request-failed** — a classification 404 *is* "unclassified", not an
 *   error, so the unclassified branch covers it; a genuine failure on either
 *   read leaves that half reading as absent rather than blocking the page,
 *   whose own failure state is owned by `WorkspaceShell`.
 * - **Read-only** — the whole card.
 * - **Permission-denied · archived · conflicting edits** — **N/A**.
 */
export function HandoffCard({
  complaintId,
  classificationId,
  isDraft,
}: HandoffCardProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      <Title mb={6} order={6}>
        Classification &amp; forwarding
      </Title>
      <Text c="dimmed" mb="xs" size="xs">
        A complaint is classified before it is handed on — a government body
        cannot be chosen before anyone has decided what kind of complaint it is.
      </Text>

      <Stack gap="xs">
        <ClassificationHalf
          classificationId={classificationId}
          complaintId={complaintId}
          isDraft={isDraft}
        />
        <ForwardingHalf complaintId={complaintId} isDraft={isDraft} />
      </Stack>
    </Paper>
  );
}

/**
 * Branches before it queries.
 *
 * An unclassified complaint's record GET returns 404 — a real, expected state,
 * not an error — so there is nothing worth asking for. The read lives in
 * `ClassifiedBody`, which only mounts once the complaint itself says a record
 * exists.
 */
function ClassificationHalf({
  complaintId,
  classificationId,
  isDraft,
}: HandoffCardProps) {
  const isClassified = Boolean(classificationId) && !isDraft;

  return (
    <Half
      body={
        isClassified ? (
          <ClassifiedBody complaintId={complaintId} />
        ) : (
          <Text c="dimmed" size="sm">
            Unclassified. Nothing can be forwarded until a category and a
            location are on record.
          </Text>
        )
      }
      href={`/complaints/${complaintId}/classification`}
      icon={<TagIcon aria-hidden size={15} />}
      linkLabel={
        isClassified ? "Open Classification" : "Classify this complaint"
      }
      title="Classification"
    />
  );
}

function ClassifiedBody({ complaintId }: HandoffBodyProps) {
  const { data, isPending } = useClassification(complaintId);

  if (isPending) return <Skeleton height={18} width={180} />;

  if (!data) {
    return (
      <Text c="dimmed" size="sm">
        Assigned. The detail did not load — open the tab to read it.
      </Text>
    );
  }

  return (
    <Group gap={6} wrap="wrap">
      <Badge color="teal" size="sm" variant="light">
        {data.lifecycleStatus}
      </Badge>
      <Text c="dimmed" size="sm">
        Assigned, with {data.revisions.length}{" "}
        {data.revisions.length === 1 ? "revision" : "revisions"} on record.
      </Text>
    </Group>
  );
}

/** The same shape: a draft has no handoffs, so it makes no request. */
function ForwardingHalf({
  complaintId,
  isDraft,
}: Omit<HandoffCardProps, "classificationId">) {
  return (
    <Half
      body={
        isDraft ? (
          <Text c="dimmed" size="sm">
            A draft is never forwarded. Register it first.
          </Text>
        ) : (
          <ForwardingBody complaintId={complaintId} />
        )
      }
      href={`/complaints/${complaintId}/forwarding`}
      icon={<PaperPlaneTiltIcon aria-hidden size={15} />}
      linkLabel="Open Forwarding"
      title="Forwarding"
    />
  );
}

function ForwardingBody({ complaintId }: HandoffBodyProps) {
  const { data, isPending } = useForwardingEvents(complaintId);

  if (isPending) return <Skeleton height={18} width={180} />;

  const events = data ?? [];
  const latest = latestEvent(events);
  const sentCount = events.filter((event) => event.status === "sent").length;

  if (!latest) {
    return (
      <Text c="dimmed" size="sm">
        No handoff yet.
      </Text>
    );
  }

  return (
    <Group gap={6} wrap="wrap">
      <Badge
        color={
          latest.status === "sent"
            ? "teal"
            : latest.status === "delivery_failed"
              ? "red"
              : "blue"
        }
        size="sm"
        variant="light"
      >
        {FORWARDING_EVENT_STATUS_LABEL[latest.status]}
      </Badge>
      <Text size="sm">{latest.bodyNameEn}</Text>
      {sentCount > 1 && (
        <Text c="dimmed" size="sm">
          · {sentCount} bodies have been sent this complaint
        </Text>
      )}
    </Group>
  );
}

/**
 * The newest handoff.
 *
 * `createdAt.ad` is a `YYYY-MM-DD` string, so a lexical comparison *is* a
 * chronological one — no Date parsing, and no dependence on the list arriving
 * in any particular order.
 */
function latestEvent(events: ForwardingEvent[]): ForwardingEvent | null {
  return events.reduce<ForwardingEvent | null>(
    (newest, event) =>
      !newest || event.createdAt.ad > newest.createdAt.ad ? event : newest,
    null,
  );
}

function Half({ icon, title, body, href, linkLabel }: HandoffHalfProps) {
  return (
    <Stack gap={4}>
      <Group gap={6} justify="space-between" wrap="nowrap">
        <Group c="dimmed" gap={6} wrap="nowrap">
          {icon}
          <Text fw={600} fz="xs" tt="uppercase">
            {title}
          </Text>
        </Group>
        <Anchor component={Link} href={href} size="xs">
          {linkLabel} →
        </Anchor>
      </Group>
      {body}
    </Stack>
  );
}
