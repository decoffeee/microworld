"use client";

import { Badge, Box, Button, Group, Modal, Stack, Text } from "@peppermint/ui";
import {
  CheckCircleIcon,
  LinkSimpleIcon,
  ProhibitIcon,
  XIcon,
} from "@peppermint/ui/icons";

import { ComplaintStatusChip } from "@/components";

import { MATCH_FACTOR_LABELS } from "../../candidates.constants";
import type { CandidateComplaintRef } from "../../candidates.types";
import { buildComparisonRows } from "../../candidates.utils";

import classes from "./ComparisonModal.module.css";
import type { ComparisonModalProps } from "./ComparisonModal.types";

/**
 * The pair, field against field, with the decision beside it.
 *
 * **The question:** looking at everything the registry knows about both
 * records, are these one incident?
 *
 * The card in the queue carries only what a triage glance needs. This is where
 * a person who is not sure comes to actually compare — same fields, same order,
 * two columns of identical width, so the eye can run down either side without
 * re-finding the label each time.
 *
 * Agreement is marked only where agreeing is *evidence*. Two complaints sharing
 * a source channel is a coincidence; two already sitting in the same duplicate
 * group is close to a decided question. Marking every equal string would
 * manufacture a case the proposer never made — which is the same reason the
 * score is presented as theirs and not as a verdict.
 *
 * Nothing here decides anything on its own: both buttons open the confirms the
 * card already owns, so the reason-for-rejection floor and the link consequence
 * copy are written once.
 *
 * ## Output contract
 * - **Loading / Empty / No-results / Request-failed** — N/A: this renders a
 *   candidate the queue already fetched and holds in memory.
 * - **Read-only** — the decided branch: a colleague's call and reason, with no
 *   controls to re-ask it.
 * - **Permission-denied / Archived / Conflicting edits** — N/A, as in
 *   `candidates.tsx`.
 * - **Unsaved changes** — N/A by construction: this modal holds no draft state.
 *   Nothing here is typed, so closing it can never discard work. The one input
 *   in this flow — the rejection reason — lives in `openReasonConfirmModal`,
 *   which owns its own guard.
 */
export function ComparisonModal({
  candidate,
  opened,
  onClose,
  onAccept,
  onReject,
  acceptPending,
  rejectPending,
}: ComparisonModalProps) {
  const rows = buildComparisonRows(candidate.complaintA, candidate.complaintB);

  return (
    <Modal
      onClose={onClose}
      opened={opened}
      size="xl"
      title="Compare — is this one incident?"
    >
      {/* The theme zeroes the modal body's padding; the gutter is restored on
          the content containers, never through the modal's own `styles`. */}
      <Box className={classes.layout}>
        <Box p="md">
          <Box className={classes.headerRow}>
            <Text c="dimmed" fz={10} tt="uppercase">
              Field
            </Text>
            <ComparisonHead complaint={candidate.complaintA} />
            <ComparisonHead complaint={candidate.complaintB} />
          </Box>

          {rows.map((row) => (
            <Box className={classes.row} key={row.label}>
              <Stack gap={2}>
                <Text c="dimmed" size="xs">
                  {row.label}
                </Text>
                {row.same ? (
                  <Group c="teal" gap={4} wrap="nowrap">
                    <CheckCircleIcon aria-hidden size={12} />
                    <Text fz={10} fw={500}>
                      match
                    </Text>
                  </Group>
                ) : null}
                {row.note ? (
                  <Text c="dimmed" fz={10}>
                    {row.note}
                  </Text>
                ) : null}
              </Stack>
              <Text size="sm">{row.a}</Text>
              <Text size="sm">{row.b}</Text>
            </Box>
          ))}
        </Box>

        <Stack className={classes.actions} gap="md" p="md">
          <Stack gap={4}>
            <Text fw={600} size="xs">
              The proposal
            </Text>
            {/* The score travelled with the proposal — a colleague's hint, never
                restated here as a verdict (see candidates.tsx). */}
            <Text c="dimmed" size="xs">
              score {candidate.score} · proposed by {candidate.proposedBy},{" "}
              {candidate.proposedAtLabel}
            </Text>
            {candidate.matchFactors.length > 0 ? (
              <Group gap={4} mt={2}>
                {candidate.matchFactors.map((factor) => (
                  <Badge color="gray" key={factor} size="xs" variant="light">
                    {MATCH_FACTOR_LABELS[factor]}
                  </Badge>
                ))}
              </Group>
            ) : null}
          </Stack>

          <ComparisonDecision
            acceptPending={acceptPending}
            candidate={candidate}
            onAccept={onAccept}
            onReject={onReject}
            rejectPending={rejectPending}
          />
        </Stack>
      </Box>
    </Modal>
  );
}

function ComparisonHead({ complaint }: { complaint: CandidateComplaintRef }) {
  return (
    <Stack gap={4}>
      <Text fw={600} size="sm">
        {complaint.title}
      </Text>
      <Group gap={6} wrap="nowrap">
        {complaint.publicId ? (
          <Text ff="monospace" fz="xs">
            {complaint.publicId}
          </Text>
        ) : (
          <Text c="dimmed" fs="italic" fz="xs">
            Draft — no public ID yet
          </Text>
        )}
        <ComplaintStatusChip status={complaint.status} />
      </Group>
    </Stack>
  );
}

type ComparisonDecisionProps = Pick<
  ComparisonModalProps,
  "candidate" | "onAccept" | "onReject" | "acceptPending" | "rejectPending"
>;

/**
 * Controls while `pending`; a colleague's recorded call otherwise. Same rule as
 * the card — a decided candidate is never re-asked, only reported.
 */
function ComparisonDecision({
  candidate,
  onAccept,
  onReject,
  acceptPending,
  rejectPending,
}: ComparisonDecisionProps) {
  if (candidate.decision !== "pending") {
    const accepted = candidate.decision === "accepted";

    return (
      <Stack gap={4}>
        <Group c={accepted ? "teal" : "dimmed"} gap={4} wrap="nowrap">
          {accepted ? (
            <CheckCircleIcon aria-label="Linked" size={14} />
          ) : (
            <ProhibitIcon aria-label="Rejected" size={14} />
          )}
          <Text fw={500} size="xs">
            {accepted ? "Linked" : "Rejected"}
          </Text>
        </Group>
        <Text c="dimmed" size="xs">
          by {candidate.decidedBy}, {candidate.decidedAtLabel}
        </Text>
        {candidate.decisionReason ? (
          <Text size="xs">{candidate.decisionReason}</Text>
        ) : null}
      </Stack>
    );
  }

  return (
    <Stack gap={6}>
      <Button
        leftSection={<LinkSimpleIcon size={14} />}
        loading={acceptPending}
        onClick={onAccept}
        size="xs"
      >
        Same incident — link
      </Button>
      <Button
        color="gray"
        leftSection={<XIcon size={14} />}
        loading={rejectPending}
        onClick={onReject}
        size="xs"
        variant="subtle"
      >
        Different — reject with a reason
      </Button>
    </Stack>
  );
}
