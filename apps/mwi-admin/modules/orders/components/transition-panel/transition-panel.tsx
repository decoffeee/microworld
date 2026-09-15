"use client";

import { useState } from "react";

import { Button, Modal, Stack, Text, Textarea } from "@peppermint/ui";

import {
  ordersErrorCode,
  TRANSITION_NOTE_DESCRIPTION,
  TRANSITION_NOTE_LABEL,
  TRANSITIONS,
  isTerminal,
} from "../../orders.constants";
import { useTransitionOrder } from "../../orders.hooks";
import type { TransitionEdge } from "../../orders.constants";
import type { TransitionPanelProps } from "./transition-panel.types";

/** §7 caps the note at 255. */
const NOTE_MAX = 255;

/**
 * The next step — and only the steps the machine allows.
 *
 * ## Only reachable edges render
 *
 * §5 lists ten edges and the endpoint accepts **nothing else**. `TRANSITIONS`
 * keyed by the current status is the whole of what is offered, so there is no
 * button that exists to fail. A stale screen posting an outdated transition gets
 * `ORDERS_ORDER_TRANSITION_INVALID` and **never a double apply** — the row is
 * locked server-side — but offering the edge in the first place would be
 * promising something the machine has already ruled out.
 *
 * ## Every edge with an invisible consequence is confirmed, and says it
 *
 * `.claude/DESIGN.md` §1.10: a confirmation *explains consequences*; it does not
 * ask for certainty. The three that matter here are all invisible from this
 * screen:
 *
 * - **cancel and accept-a-return** put every line back on the shelf in the
 *   inventory ledger and re-derive the payment status — three effects in two
 *   other apps, from one press;
 * - **mark as delivered** stamps a date that cannot be changed afterwards;
 * - **reject a return** leaves that date alone, which is the non-obvious half.
 *
 * An edge with no consequence — *confirm*, *start picking* — is a plain button.
 * `.claude/DESIGN.md` Part 3's modifier: friction is a resource, and spending it
 * on the steps an operator takes forty times a day would make the screen hostile
 * without making anything safer.
 *
 * ## The note is the customer's, and the field says so
 *
 * §7: `note` is *"customer-visible in the timeline"*. There is **no internal
 * note field on this endpoint** — `staff_note` exists and has no write path
 * (§9) — so an operator who wants to record something private has nowhere to put
 * it here, and the label has to stop them putting it in front of the customer.
 *
 * ### Output contract
 *
 * A terminal order renders one line, not an empty panel — *"nothing more to
 * do"* is information. Pending-mutation is the pressed button's own. The
 * `TRANSITION_INVALID` case is handled here rather than by the shared refusal
 * table, because its answer is *refresh*, not a sentence about the input.
 */
export function TransitionPanel({ order }: TransitionPanelProps) {
  const transition = useTransitionOrder(order.id);
  const [pending, setPending] = useState<TransitionEdge>();
  const [note, setNote] = useState("");

  const edges = TRANSITIONS[order.status] ?? [];

  if (isTerminal(order.status)) {
    return (
      <Text c="dimmed" size="xs">
        This order is closed. There is nothing more to do to it.
      </Text>
    );
  }

  const run = (edge: TransitionEdge, withNote: string) => {
    transition.mutate(
      { to_status: edge.to, note: withNote.trim() || undefined },
      {
        onSuccess: () => {
          setPending(undefined);
          setNote("");
        },
        onError: (error) => {
          if (ordersErrorCode(error) === "ORDERS_ORDER_TRANSITION_INVALID") {
            // Somebody else moved it. The hook's notification already said so;
            // closing the dialogue is what stops a second attempt against a
            // status that no longer exists.
            setPending(undefined);
          }
        },
      },
    );
  };

  return (
    <Stack gap="xs">
      {edges.map((edge) => (
        <Button
          color={edge.destructive ? "red" : undefined}
          fullWidth
          key={edge.to}
          loading={transition.isPending && pending?.to === edge.to}
          onClick={() => {
            // An edge with a consequence is confirmed; one without is not.
            if (edge.consequence) {
              setPending(edge);
              setNote("");
            } else {
              setPending(edge);
              run(edge, "");
            }
          }}
          variant={edge.destructive ? "subtle" : "filled"}
        >
          {edge.label}
        </Button>
      ))}

      <Modal
        onClose={() => setPending(undefined)}
        opened={Boolean(pending?.consequence)}
        title={pending?.label}
      >
        {pending ? (
          // The theme renders modal bodies edge-to-edge, so the padding is
          // restored on a wrapper here — never via the modal's own `styles`.
          <Stack gap="md" p="md">
            <Text size="sm">{pending.consequence}</Text>

            <Textarea
              autosize
              description={TRANSITION_NOTE_DESCRIPTION}
              label={TRANSITION_NOTE_LABEL}
              maxLength={NOTE_MAX}
              minRows={2}
              onChange={(event) => setNote(event.currentTarget.value)}
              value={note}
            />

            <Button
              color={pending.destructive ? "red" : undefined}
              loading={transition.isPending}
              onClick={() => run(pending, note)}
            >
              {pending.label}
            </Button>
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}
