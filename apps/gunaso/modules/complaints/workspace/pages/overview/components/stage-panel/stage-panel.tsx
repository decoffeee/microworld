"use client";

import Link from "next/link";

import { openReasonConfirmModal } from "@peppermint/admin";
import {
  Box,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  modals,
} from "@peppermint/ui";
import {
  ArrowRightIcon,
  ArrowUUpLeftIcon,
  CheckCircleIcon,
  HourglassMediumIcon,
} from "@peppermint/ui/icons";

import {
  ComplaintStages,
  useComplaintStages,
} from "../../../../components/complaint-pipeline";
import {
  MOVE_NATURES,
  complaintMovesFor,
  moveNature,
} from "../../../../workspace.constants";
import { useChangeStatus } from "../../../../workspace.hooks";
import type {
  StatusMove,
  StatusMoveDirection,
} from "../../../../workspace.types";
import type {
  MoveButtonProps,
  StageMoveGroupProps,
  StagePanelProps,
} from "./stage-panel.types";
import { stageGateway } from "./stage-panel.utils";

/**
 * The third column: where this complaint is on the journey, and how to move it.
 *
 * **The question:** which stage is this on, and what takes it to the next one?
 *
 * The five stages read top to bottom, the outstanding one explains itself, and
 * below them the moves are grouped by **direction** rather than listed flat —
 * "Take it forward", "Send it back", "Park it". A flat list of four buttons
 * makes an operator work out for themselves that "Reopen" and "Mark resolved"
 * pull in opposite directions.
 *
 * ## Why some stages are a link and not a button
 *
 * Three of the five are not a status change at all: they are finished by
 * filling in a form, and the status follows. A "next stage" button that set the
 * status directly would let someone mark a complaint classified without
 * classifying it, or forwarded with no message ever having left the ministry —
 * the single worst lie this system could tell a complainant. So those stages
 * offer the **screen that does the work**; only the moves the transition map
 * actually permits are buttons, and each keeps its confirmation and its reason
 * gate (`openReasonConfirmModal`, ten characters, required whenever the
 * *current* status is `resolved` or `closed`).
 *
 * The header's status menu is the same set of moves in a compact form, for the
 * six tabs that have no room for this panel. Both read `complaintMovesFor`, so
 * they cannot disagree about what is legal.
 *
 * ## Output contract
 *
 * - **Empty** — a draft shows every stage waiting and one gateway: register it.
 * - **Loading** — the forwarding stages render as unknown rather than "not
 *   yet", and no gateway or caption is offered until that read lands.
 * - **Request-failed** — same as loading; the page's own failure belongs to
 *   `WorkspaceShell`, and every move surfaces its own error notification.
 * - **Pending mutation** — every button in the panel disables while one move is
 *   in flight; two moves must not race.
 * - **Read-only** — a complaint with no legal move shows the stages and no
 *   button group at all. Absent, not disabled.
 * - **Permission-denied · archived · conflicting edits** — **N/A**.
 */
export function StagePanel({ complaint }: StagePanelProps) {
  const changeStatus = useChangeStatus(complaint.id);
  const { stages, outstanding, nextStep } = useComplaintStages(complaint);

  const isDraft = !complaint.publicId;
  const gateway = outstanding
    ? stageGateway(outstanding.key, complaint.id)
    : null;

  const moves = complaintMovesFor(complaint.status, isDraft);
  const byDirection = (direction: StatusMoveDirection) =>
    moves.filter((move) => move.direction === direction);

  const handleMove = (move: StatusMove) => {
    if (move.requiresReason) {
      openReasonConfirmModal({
        title: move.label,
        consequence: move.consequence,
        confirmLabel: move.label,
        destructive: move.destructive,
        onConfirm: (reason) =>
          changeStatus.mutateAsync({ to: move.to, reason }),
      });
      return;
    }

    modals.openConfirmModal({
      title: move.label,
      children: <Text size="sm">{move.consequence}</Text>,
      labels: { confirm: move.label, cancel: "Cancel" },
      confirmProps: { color: move.destructive ? "red" : undefined },
      // The theme zeroes modal body padding app-wide; a confirm modal restores
      // its own through `styles.inner`, per CLAUDE.md's Modals rule.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => changeStatus.mutateAsync({ to: move.to, reason: "" }),
    });
  };

  return (
    <Paper p="md" radius="sm" withBorder>
      <Text c="dimmed" fz="xs" tt="uppercase">
        Stage
      </Text>

      <Box mt="xs">
        <ComplaintStages caption={nextStep ?? undefined} stages={stages} />
      </Box>

      {gateway && (
        <Button
          component={Link}
          fullWidth
          href={gateway.href}
          mt="sm"
          size="xs"
        >
          {gateway.label}
        </Button>
      )}

      {moves.length > 0 && (
        <>
          <Divider my="sm" />
          <Stack gap="sm">
            <StageMoveGroup
              direction="advance"
              hint="Moves this complaint toward being finished."
              isPending={changeStatus.isPending}
              moves={byDirection("advance")}
              onMove={handleMove}
              title="Take it forward"
            />
            <StageMoveGroup
              direction="back"
              hint="Returns it to work already done once. Recorded either way."
              isPending={changeStatus.isPending}
              moves={byDirection("back")}
              onMove={handleMove}
              title="Send it back"
            />
            <StageMoveGroup
              direction="hold"
              hint="Neither forward nor back — the office is waiting on someone outside it."
              isPending={changeStatus.isPending}
              moves={byDirection("hold")}
              onMove={handleMove}
              title="Park it"
            />
          </Stack>
        </>
      )}
    </Paper>
  );
}

/**
 * One direction's worth of moves.
 *
 * Renders nothing when that direction has none — an empty heading over no
 * buttons tells an operator a capability exists that does not.
 */
function StageMoveGroup({
  direction,
  title,
  hint,
  moves,
  isPending,
  onMove,
}: StageMoveGroupProps) {
  if (moves.length === 0) return null;

  return (
    <Stack gap={6}>
      <Group gap={5} wrap="nowrap">
        <Box aria-hidden c="dimmed">
          <DirectionIcon direction={direction} />
        </Box>
        <Text c="dimmed" fw={600} fz="xs" tt="uppercase">
          {title}
        </Text>
      </Group>
      <Text c="dimmed" fz="xs">
        {hint}
      </Text>
      {moves.map((move) => (
        <MoveButton
          isPending={isPending}
          key={move.to}
          move={move}
          onMove={onMove}
        />
      ))}
    </Stack>
  );
}

/**
 * One move, as a target rather than a word.
 *
 * **The question the button answers:** what am I about to do, and what happens
 * if I do it?
 *
 * It used to answer only the first half — a bare `Button` reading "Close", with
 * the consequence held back until the confirmation. That makes the confirmation
 * the place where someone finds out what they picked, which is a decision taken
 * blind and then defended by a dialog. The sentence is already written
 * (`move.consequence`, one string, shown here *and* in the confirmation) so
 * there is no reason to withhold it.
 *
 * Three parts, left to right:
 *
 * - **A tinted glyph** naming the *nature* of the act — a green check for a move
 *   that finishes the matter, a red lock for one that stops work, an amber
 *   undo for one that returns it, a blue hourglass for one that parks it. The
 *   nature is carried by the glyph *shape* as much as the hue, and the sentence
 *   beneath says it in words: nothing here depends on colour alone.
 * - **The act, then what it does** — `xs` semibold over a dimmed line.
 * - **An arrow**, right-aligned, saying the press leads somewhere. Every one of
 *   these opens a confirmation; the arrow is what promises that, so the button
 *   does not read as the act itself.
 *
 * The chrome stays `variant="default"` on all of them, destructive included. A
 * red-filled block would make Close the loudest thing in the panel — it is the
 * ordinary end of a complaint's life, not an alarm. The colour that matters
 * sits in the glyph, and the reason gate does the actual guarding.
 */
function MoveButton({ move, isPending, onMove }: MoveButtonProps) {
  const nature = MOVE_NATURES[moveNature(move)];

  return (
    <Button
      disabled={isPending}
      // `h="auto"` because the label is two lines; without it Mantine's fixed
      // control height clips the consequence.
      h="auto"
      justify="space-between"
      leftSection={
        <nature.icon
          aria-hidden
          color={`var(--mantine-color-${nature.color}-filled)`}
          size={16}
          weight="fill"
        />
      }
      px="sm"
      py={8}
      rightSection={<ArrowRightIcon aria-hidden size={13} />}
      size="xs"
      // Mantine's button label is `nowrap`; the consequence has to wrap.
      styles={{ label: { whiteSpace: "normal" } }}
      variant="default"
      onClick={() => onMove(move)}
    >
      {/* Spans, not a `Stack` — this lives inside the button's own `<span>`,
          and a `div` (or `Text`'s default `<p>`) in there is invalid markup. */}
      <Box
        component="span"
        display="block"
        style={{ textAlign: "left", whiteSpace: "normal" }}
      >
        <Text component="span" display="block" fw={600} fz="xs" lh={1.3}>
          {move.label}
        </Text>
        <Text
          c="dimmed"
          component="span"
          display="block"
          fw={400}
          fz={11}
          lh={1.35}
          mt={2}
        >
          {move.consequence}
        </Text>
        {/* Stated on the button, not discovered in the dialog: a move that
            demands a written reason is a heavier act than one that does not,
            and that belongs to the decision, not to the confirmation. */}
        {move.requiresReason && (
          <Text
            c="dimmed"
            component="span"
            display="block"
            fw={600}
            fz={10}
            lh={1.3}
            mt={4}
            tt="uppercase"
          >
            Reason required
          </Text>
        )}
      </Box>
    </Button>
  );
}

function DirectionIcon({ direction }: { direction: StatusMoveDirection }) {
  if (direction === "back") return <ArrowUUpLeftIcon size={13} />;
  if (direction === "hold") return <HourglassMediumIcon size={13} />;
  return <CheckCircleIcon size={13} />;
}
