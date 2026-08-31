"use client";

import Link from "next/link";

import { openReasonConfirmModal } from "@peppermint/admin";
import { Box, Button, Group, Menu, Text, modals } from "@peppermint/ui";
import { CaretDownIcon, SealCheckIcon } from "@peppermint/ui/icons";

// Deep paths, not the workspace barrel: that barrel pulls `WorkspaceShell` →
// `WorkspaceHeader` → `@/components`, which is this file. The constants and the
// hooks have no such tail.
import {
  MOVE_NATURES,
  complaintMovesFor,
  moveNature,
} from "@/modules/complaints/workspace/workspace.constants";
import { useChangeStatus } from "@/modules/complaints/workspace/workspace.hooks";
import type { StatusMove } from "@/modules/complaints/workspace/workspace.types";

import { COMPLAINT_TONES, ComplaintStatusChip } from "../complaint-status-chip";
import type { ComplaintStatusMenuProps } from "./complaint-status-menu.types";

/**
 * The status, as a lever.
 *
 * **The question:** what state is this complaint in, and where may it go from
 * here?
 *
 * `.claude/DESIGN.md` §1.9 forbids a state and the action that changes it from
 * wearing the same shape, so this is deliberately **not** a badge with a caret
 * bolted on. It is a button — square corners, a border, a caret — carrying a
 * tone dot and the status word. A reader who has learned that a pill is a fact
 * still reads a pill as a fact everywhere else in the app; only this control
 * looks like something you press.
 *
 * Where no move is legal, the button is not disabled — it is replaced by
 * `ComplaintStatusChip`, the plain fact. A dead lever is worse than none.
 *
 * `fill` makes the trigger the whole table cell — full width, full row height,
 * square, tinted in the status's own tone. The cell must carry
 * `{ padding: 0, position: "relative" }`; the button then stretches between its
 * edges. It is for a column that carries nothing but this control: the press target stops being a small button the eye
 * has to aim at, and the column becomes scannable by colour down its length.
 * The tone is a `light` tint rather than a solid fill, because ten saturated
 * blocks down a page shout over the titles beside them; the dot carries the
 * same tone at full strength, and the label keeps its full contrast either way
 * — colour is never the only carrier (DESIGN.md Layer 4).
 *
 * The options come from `complaintMovesFor`, never from the `ComplaintStatus`
 * enum. A status this record cannot legally reach is structurally unable to
 * appear here. Forwarding-owned statuses are absent by the same route: they are
 * the consequence of a real SMTP conversation, and no button may claim one.
 *
 * ## Output contract
 *
 * - **Loading** — N/A; the status is already in hand wherever this renders.
 * - **Empty** — no legal move renders the chip instead (see above).
 * - **Error** — the mutation's own red notification, via `useAppMutation`.
 * - **Pending mutation** — the button shows a loader and the menu is inert.
 * - **Read-only** — a draft's only item is a link to the register screen; no
 *   status may be set by hand from a table row.
 * - **Permission-denied** — N/A; entry to both surfaces is already gated.
 */
export function ComplaintStatusMenu({
  complaintId,
  status,
  isDraft,
  size = "xs",
  fill = false,
}: ComplaintStatusMenuProps) {
  const changeStatus = useChangeStatus(complaintId);

  const tone = COMPLAINT_TONES[status];
  const moves = complaintMovesFor(status, isDraft);

  // A registered complaint with nowhere legal to go is reporting a fact, not
  // offering one. Draft is the exception: it always has the register route.
  if (!isDraft && moves.length === 0) {
    // In fill mode the cell has no padding of its own, so the fact has to bring
    // it — otherwise the chip sits flush against the row divider. Stretched the
    // same way the button is, so the chip stays centred in the row.
    return fill ? (
      <Group
        align="center"
        justify="flex-start"
        px="sm"
        style={{ position: "absolute", inset: 0 }}
      >
        <ComplaintStatusChip size={size} status={status} />
      </Group>
    ) : (
      <ComplaintStatusChip size={size} status={status} />
    );
  }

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
    // `bottom-end`: the trigger sits at the right edge of the workspace header,
    // so a dropdown anchored left would hang off the page and get shifted back
    // by the positioner anyway. In a table cell the difference is invisible.
    // 310 rather than 280 — each item carries a sentence, and a consequence that
    // wraps to four lines is not read. The type inside runs a step below body
    // size: this is a dense operational menu read at a glance, and the sentence
    // under each move is a gloss on the act, not prose to settle into.
    <Menu position="bottom-end" shadow="md" width={310} withinPortal>
      <Menu.Target>
        <Button
          aria-label={`Status: ${tone.label}. Change it.`}
          color={fill ? tone.color : undefined}
          // The dot rides both shapes. Inline it is the only carrier of tone;
          // filling a cell it is the solid, saturated reading of a tint the
          // surface can only state softly — and it keeps the two shapes the
          // same object, so an operator who learns one has learned the other.
          leftSection={<ToneDot color={tone.color} />}
          loading={changeStatus.isPending}
          rightSection={<CaretDownIcon aria-hidden size={11} />}
          size={size === "sm" ? "compact-sm" : "compact-xs"}
          title={tone.description}
          variant={fill ? "light" : "default"}
          {...(fill
            ? {
                // Dot and word sit together at the left edge, where the eye
                // runs down the column; the caret is pushed to the far right by
                // the label's auto margin, so it reads as the control's handle
                // rather than as part of the status.
                justify: "flex-start",
                styles: { label: { marginRight: "auto" } },
                // The cell's own padding is gone, so the block carries it —
                // the table's own horizontal spacing, so the dot lands where a
                // normal cell's text would.
                px: "sm",
                // Pinned to the cell box, not sized by a percentage: a `td` has
                // no definite height, so `height: 100%` on a child resolves to
                // auto and the button stays button-sized. Stretching it between
                // `top: 0` and `bottom: 0` inside the (relatively positioned,
                // zero-padding) cell gives the row's real height — so a
                // one-line row and a two-line row both end level. `radius: 0`
                // because a rounded corner inside a square cell reads as a
                // floating chip again.
                style: {
                  position: "absolute",
                  inset: 0,
                  width: "auto",
                  height: "auto",
                  borderRadius: 0,
                },
              }
            : {})}
          // The table row behind this is not a click target, but the shell's
          // cell is — stop the press from being read twice.
          onClick={(event) => event.stopPropagation()}
        >
          {tone.label}
        </Button>
      </Menu.Target>

      <Menu.Dropdown>
        {isDraft ? (
          <>
            <Menu.Label>Not registered</Menu.Label>
            <Menu.Item
              component={Link}
              href={`/registry/${complaintId}/edit`}
              leftSection={<SealCheckIcon aria-hidden size={14} />}
            >
              <Text fw={600} fz="xs">
                Register this complaint…
              </Text>
              <Text c="dimmed" fz={11} lh={1.35} mt={2}>
                Opens the registry screen. Registering mints the complaint ID
                and cannot be undone.
              </Text>
            </Menu.Item>
          </>
        ) : (
          <>
            <Menu.Label>Move to</Menu.Label>
            {moves.map((move) => (
              <MoveItem key={move.to} move={move} onMove={handleMove} />
            ))}
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

/**
 * One move, as a menu item: nature glyph, the act, and what it does.
 *
 * The same three parts the stage panel's buttons carry, because they are the
 * same moves offered twice — an operator who learns the red lock on the Overview
 * tab must find it here too (DESIGN.md §1.8). The `move.consequence` sentence is
 * the *same string* the confirmation then shows, so no one meets it for the
 * first time in a dialog and has to reverse a decision they already made.
 *
 * Not tinted red for a destructive move, unlike before. The glyph names the
 * nature; a whole item painted red on a menu where the neighbouring items are
 * plain reads as an error rather than as an ordinary end to a complaint's life,
 * and the reason gate is what actually guards it.
 */
function MoveItem({
  move,
  onMove,
}: {
  move: StatusMove;
  onMove: (move: StatusMove) => void;
}) {
  const nature = MOVE_NATURES[moveNature(move)];

  return (
    <Menu.Item
      leftSection={
        <nature.icon
          aria-hidden
          color={`var(--mantine-color-${nature.color}-filled)`}
          size={15}
          weight="fill"
        />
      }
      onClick={() => onMove(move)}
    >
      <Text fw={600} fz="xs">
        {move.label}
      </Text>
      <Text c="dimmed" fz={11} lh={1.35} mt={2}>
        {move.consequence}
      </Text>
      {move.requiresReason && (
        <Text c="dimmed" fw={600} fz={10} mt={3} tt="uppercase">
          Reason required
        </Text>
      )}
    </Menu.Item>
  );
}

/** The tone, as a dot. Never the only carrier — the label sits beside it. */
function ToneDot({ color }: { color: string }) {
  return (
    <Group aria-hidden gap={0}>
      <Box
        h={7}
        style={{ borderRadius: "50%" }}
        w={7}
        bg={`var(--mantine-color-${color}-filled)`}
      />
    </Group>
  );
}
