"use client";

import { useState } from "react";

import { RowActionsMenu, openReasonConfirmModal } from "@peppermint/admin";
import type { RowAction } from "@peppermint/admin";
import { Badge, Box, Card, Group, Stack, Text, modals } from "@peppermint/ui";
import {
  ArrowsLeftRightIcon,
  ArrowsOutSimpleIcon,
  CheckCircleIcon,
  LinkSimpleIcon,
  ProhibitIcon,
  XIcon,
} from "@peppermint/ui/icons";

import { ComplaintStatusChip } from "@/components";

import { MATCH_FACTOR_LABELS } from "../../candidates.constants";
import type {
  CandidateComplaintRef,
  DuplicateCandidate,
} from "../../candidates.types";
import { buildComparisonGlance } from "../../candidates.utils";
import { ComparisonModal } from "../comparison-modal";

import classes from "./CandidateCard.module.css";
import type { CandidateCardProps } from "./CandidateCard.types";

/**
 * One proposed pair, and the decision it is waiting on — or already carries.
 *
 * **This card is the whole reason the queue is not a table.** A row can show
 * one record and one action column; this needs two complaints held as peers,
 * the evidence between them, and *two* independent decisions attached to the
 * pair rather than to either complaint alone. Collapsing that into columns
 * would either lose the "and" or imply one complaint is the row and the other
 * is a detail — neither is true (UC-009 flow: "Never collapse suggestion →
 * candidate → accept into one button").
 *
 * The two sides sit **beside each other at exactly equal width**, joined by a
 * left-right arrow. Equal is the whole point: an unequal split reads as subject
 * and detail, and neither complaint is subordinate to the other. The grid says
 * `minmax(0, 1fr)` rather than `1fr` precisely so one long title cannot take
 * width from the other side. Neither half is ruled or boxed: the separation
 * that helps here is between one candidate and the next, so the heavy edge sits
 * on the card itself. A rule inside would divide the two complaints, which are
 * the one thing on this card that belong together.
 *
 * Everything that is *about the pair* sits on one line below a divider: the
 * proposer's evidence, a **blink of the comparison** (already grouped or not,
 * how far apart, the two channels when they differ), and the recorded decision
 * once there is one. That blink usually settles an obvious pair on the spot;
 * anything more is one click away in `ComparisonModal`. Both read the same
 * derivation in `candidates.utils.ts`, so the preview cannot contradict the
 * table it opens.
 *
 * The acts live in a `RowActionsMenu` at the end of the pair. Hidden-beats-
 * disabled and destructive-last come with that primitive, which is why reject
 * needs no hand-placed divider here: a decided candidate simply has no link or
 * reject entry, rather than two greyed ones inviting a click.
 *
 * Link is a plain confirm — unlinking later keeps the membership row, so
 * accepting is not the irreversible act it might look like. Reject needs a
 * reason: it is the one decision this module writes to the permanent record
 * without also creating a group.
 */
export function CandidateCard({
  candidate,
  onAccept,
  onReject,
  acceptPending,
  rejectPending,
}: CandidateCardProps) {
  const [comparing, setComparing] = useState(false);

  const glance = buildComparisonGlance(
    candidate.complaintA,
    candidate.complaintB,
  );

  const openLinkConfirm = () =>
    modals.openConfirmModal({
      title: "Same incident — link these complaints?",
      children: (
        <Stack gap="sm">
          <Text size="sm">
            This links <strong>{candidate.complaintA.title}</strong> and{" "}
            <strong>{candidate.complaintB.title}</strong> as one incident. Each
            keeps its own Complaint ID, complainant, attachments, timeline and
            tracking credential — nothing is combined and nothing is removed.
          </Text>
          <Text c="dimmed" size="sm">
            This can be undone later — unlinking keeps the record, marked
            unlinked, rather than removing it.
          </Text>
        </Stack>
      ),
      labels: { confirm: "Link", cancel: "Cancel" },
      confirmProps: { color: "brand" },
      // The theme zeroes modal body padding; a confirm modal restores it
      // through `styles.inner`, never the modal's own `styles.body` (CLAUDE.md).
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => onAccept(candidate.id),
    });

  const openRejectConfirm = () =>
    openReasonConfirmModal({
      title: "Different — reject this pairing?",
      consequence:
        "The two complaints stay as they are, unrelated in the registry. Rejecting does not change either complaint on its own, and does not stop either from being proposed again in a different pairing.",
      confirmLabel: "Reject with a reason",
      reasonLabel: "Why these are not the same incident",
      onConfirm: (reason) => onReject(candidate.id, reason),
    });

  const decided = candidate.decision !== "pending";
  const saving = acceptPending || rejectPending;

  const actions: RowAction<DuplicateCandidate>[] = [
    {
      key: "compare",
      label: "View comparison",
      icon: <ArrowsOutSimpleIcon size={14} />,
      onClick: () => setComparing(true),
    },
    {
      key: "link",
      label: "Same incident — link",
      icon: <LinkSimpleIcon size={14} />,
      // Absent, not disabled: a decided candidate is reported, never re-asked.
      hidden: () => decided,
      disabled: () => saving,
      disabledReason: "Saving the last decision on this pair.",
      onClick: openLinkConfirm,
    },
    {
      key: "reject",
      label: "Different — reject with a reason",
      icon: <XIcon size={14} />,
      hidden: () => decided,
      disabled: () => saving,
      disabledReason: "Saving the last decision on this pair.",
      // Not destructive in the delete sense — nothing is removed — but it is
      // the one act here that writes a permanent reason, so it earns the
      // menu's separated last slot.
      destructive: true,
      onClick: openRejectConfirm,
    },
  ];

  return (
    <Card className={classes.card} padding="md" radius="md" withBorder>
      <Box className={classes.top}>
        <Box className={classes.pair}>
          <CandidateSide complaint={candidate.complaintA} />

          {/* Punctuation between the two, nothing more. The arrow points both
              ways because the pairing is symmetric to read even where it is
              directional to store (see candidates.fixtures.ts). */}
          <Box c="dimmed" className={classes.arrow} display="flex">
            <ArrowsLeftRightIcon aria-label="paired with" size={14} />
          </Box>

          <CandidateSide complaint={candidate.complaintB} />
        </Box>

        <RowActionsMenu
          actions={actions}
          ariaLabel="Candidate actions"
          record={candidate}
          // Labelled, not a dots icon: this menu sits alone on a card, with no
          // column of siblings to teach what it is.
          triggerLabel="Actions"
        />
      </Box>

      <Stack className={classes.meta} gap={6}>
        <Group gap={6} wrap="wrap">
          {candidate.matchFactors.map((factor) => (
            <Badge color="gray" key={factor} size="xs" variant="light">
              {MATCH_FACTOR_LABELS[factor]}
            </Badge>
          ))}
          {glance.map((fact) => (
            <Badge color="gray" key={fact} size="xs" variant="outline">
              {fact}
            </Badge>
          ))}
        </Group>

        {/* The score travelled with the proposal; it is a colleague's hint,
            never restated as a verdict — see the doc comment in candidates.tsx. */}
        <Text c="dimmed" fz={10}>
          score {candidate.score} · proposed by {candidate.proposedBy},{" "}
          {candidate.proposedAtLabel}
        </Text>

        <CandidateDecision candidate={candidate} />
      </Stack>

      <ComparisonModal
        acceptPending={acceptPending}
        candidate={candidate}
        onAccept={openLinkConfirm}
        onClose={() => setComparing(false)}
        onReject={openRejectConfirm}
        opened={comparing}
        rejectPending={rejectPending}
      />
    </Card>
  );
}

function CandidateSide({ complaint }: { complaint: CandidateComplaintRef }) {
  return (
    <Stack className={classes.side} gap={2} justify="center">
      <Text fw={600} size="sm">
        {complaint.title}
      </Text>
      <Group gap={6} wrap="nowrap">
        {complaint.publicId ? (
          <Text ff="monospace" size="xs">
            {complaint.publicId}
          </Text>
        ) : (
          <Text c="dimmed" fs="italic" size="xs">
            Draft — no public ID yet
          </Text>
        )}
        <ComplaintStatusChip status={complaint.status} />
      </Group>
    </Stack>
  );
}

/**
 * A colleague's already-made call, read-only — nothing while the pair is still
 * pending, because "no decision yet" is what the menu's two entries already
 * say. Re-asking a decided candidate is the one failure mode UC-009 calls out
 * by name, so this is not an optimisation — it is the behaviour.
 */
function CandidateDecision({ candidate }: { candidate: DuplicateCandidate }) {
  if (candidate.decision === "pending") return null;

  const accepted = candidate.decision === "accepted";

  return (
    <Group gap={6} wrap="wrap">
      <Group c={accepted ? "teal" : "dimmed"} gap={4} wrap="nowrap">
        {accepted ? (
          <CheckCircleIcon aria-label="Linked" size={14} />
        ) : (
          <ProhibitIcon aria-label="Rejected" size={14} />
        )}
        <Text fw={500} fz={10}>
          {accepted ? "Linked" : "Rejected"}
        </Text>
      </Group>
      <Text c="dimmed" fz={10}>
        by {candidate.decidedBy}, {candidate.decidedAtLabel}
      </Text>
      {candidate.decisionReason ? (
        <Text fz={10}>{candidate.decisionReason}</Text>
      ) : null}
    </Group>
  );
}
